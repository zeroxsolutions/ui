import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { cdp, page, userEvent } from 'vitest/browser';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { centreOf, touch, type Point } from '../../../../../test/pointer';
import { standardKit } from '../document/features/standard/index';
import { DocumentEditor } from '../document/react/document-editor';
import { EmailEditor } from '../profiles/email/email-editor';
import type { ChromeRequest } from './protocol';

/** The line whose text is `text`. */
function line(text: string): HTMLElement {
  return page.getByRole('textbox').getByText(text, { exact: true }).element() as HTMLElement;
}

/** The text of each top-level block of `editor`. */
function textsOf(editor: IEditor): string[] {
  return (editor.getJSON().content ?? []).map((block) => block.content?.[0]?.text ?? '');
}

/** Taps the line holding `text`, which shows the grip beside it, and returns the grip's centre. */
async function showGripBeside(text: string): Promise<Point> {
  const at = centreOf(line(text));
  await touch('start', at);
  await touch('end', at);
  const grip = page.getByRole('button', { name: 'Block handle' });
  await expect.element(grip).toBeVisible();
  return centreOf(grip.element());
}

/** Moves a finger already down at `from` to `to` in small moves, as a hand travels. */
async function slide(from: Point, to: Point): Promise<void> {
  for (let step = 1; step <= 8; step += 1) {
    await touch('move', { x: from.x + ((to.x - from.x) * step) / 8, y: from.y + ((to.y - from.y) * step) / 8 });
  }
}

/** Just below the bottom of the line holding `text`, level with `from`. */
function below(text: string, from: Point): Point {
  return { x: from.x, y: line(text).getBoundingClientRect().bottom - 2 };
}

/** Mounts a Document Editor whose chrome a host draws, as native's is, on a line for each of `texts`. */
async function mountLines(...texts: string[]): Promise<{ editor: IEditor; requests: ChromeRequest[] }> {
  let ready: IEditor | null = null;
  const requests: ChromeRequest[] = [];
  await render(
    <div className="style-nova" style={{ padding: '0 80px' }}>
      <DocumentEditor
        chrome="host"
        features={[standardKit()]}
        content={{
          type: 'doc',
          content: texts.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
        }}
        onReady={(editor) => (ready = editor)}
        onChromeRequest={(request) => requests.push(request)}
      />
    </div>,
  );
  const editor = await vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
  return { editor, requests };
}

describe('a long press on the grip, by touch', () => {
  beforeEach(async () => {
    await page.viewport(375, 700);
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  });
  afterEach(async () => {
    // A case that failed with a finger still down would leave it on the next case's page; with none down, Chromium
    // refuses the lift.
    await touch('end', { x: 0, y: 0 }).catch(() => undefined);
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
  });

  it('a long press on the grip starts a move that a release lands', async () => {
    const { editor, requests } = await mountLines('first', 'second', 'third');
    const grip = await showGripBeside('first');

    await touch('start', grip);
    await expect.element(page.getByTestId('document-editor-content')).toHaveAttribute('data-dragging');
    const to = below('second', grip);
    await slide(grip, to);
    await touch('end', to);

    await vi.waitFor(() => expect(textsOf(editor)).toEqual(['second', 'first', 'third']));
    await expect.element(page.getByTestId('document-editor-content')).not.toHaveAttribute('data-dragging');
    expect(requests.filter(({ type }) => type === 'block-menu')).toEqual([]);
  });

  it('one undo puts back the block a long press moved', async () => {
    const { editor } = await mountLines('first', 'second', 'third');
    const grip = await showGripBeside('first');
    await touch('start', grip);
    await expect.element(page.getByTestId('document-editor-content')).toHaveAttribute('data-dragging');
    const to = below('second', grip);
    await slide(grip, to);
    await touch('end', to);
    await vi.waitFor(() => expect(textsOf(editor)[0]).toBe('second'));

    await userEvent.keyboard('{ControlOrMeta>}z{/ControlOrMeta}');

    await vi.waitFor(() => expect(textsOf(editor)).toEqual(['first', 'second', 'third']));
  });

  it('a short tap on the grip still asks the host for the block menu', async () => {
    const { requests } = await mountLines('first', 'second');
    const grip = await showGripBeside('first');

    await touch('start', grip);
    await touch('end', grip);

    await vi.waitFor(() => expect(requests.at(-1)).toMatchObject({ type: 'block-menu', pos: 0 }));
    await expect.element(page.getByTestId('document-editor-content')).not.toHaveAttribute('data-dragging');
  });

  it('locked structure picks up no block on a long press, and a release moves none', async () => {
    let ready: IEditor | null = null;
    await render(
      <div className="style-nova" style={{ padding: '0 80px' }}>
        <EmailEditor
          chrome="host"
          structure="locked"
          profile={emailProfile({ variables: [] })}
          value={[
            { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text: 'first' } },
            { id: 'p2', key: 'p2', type: 'paragraph', attributes: {}, content: { text: 'second' } },
            { id: 'p3', key: 'p3', type: 'paragraph', attributes: {}, content: { text: 'third' } },
          ]}
          label="Body"
          onReady={(editor) => (ready = editor)}
        />
      </div>,
    );
    const editor = await vi.waitFor(() => {
      if (!ready) throw new Error('the editor is not ready');
      return ready;
    });
    const grip = await showGripBeside('first');

    await touch('start', grip);
    // The press has lasted long enough once the grip picked its block, which it does before asking whether it moves.
    await vi.waitFor(() => expect(editor.getSelection().isNode).toBe(true));
    await expect.element(page.getByTestId('document-editor-content')).not.toHaveAttribute('data-dragging');
    const to = below('second', grip);
    await slide(grip, to);
    await touch('end', to);

    expect(textsOf(editor)).toEqual(['first', 'second', 'third']);
  });
});
