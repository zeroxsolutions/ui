import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { mountDocument, mountEmail } from '../../../../../test/chrome-host.testing';
import { standardKit } from '../document/features/standard/index';
import { DocumentEditor } from '../document/react/document-editor';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentBridge, type ContentSnapshot } from './content-bridge';
import type { ChromeRequest } from './protocol';

/** Shows the grip beside the line holding `text`, as a pointer over it does, and taps it. */
async function tapGripOf(text: string): Promise<DOMRect> {
  await userEvent.hover(page.getByRole('textbox').getByText(text));
  const grip = page.getByRole('button', { name: 'Block handle' });
  await expect.element(grip).toBeVisible();
  const rect = (grip.element() as HTMLElement).getBoundingClientRect();
  await userEvent.click(grip);
  return rect;
}

interface BridgedDocument {
  editor: IEditor;
  bridge: ContentBridge;
  requests: ChromeRequest[];
  /** The block menu the content last sent, after running the frames it asked for. */
  blockMenu(): ContentSnapshot['blockMenu'];
  /** The text of each top-level block. */
  texts(): string[];
}

/**
 * Mounts a Document Editor whose chrome a host draws, on a line for each of `texts`, and starts a bridge on it with
 * the source the editor hands.
 */
async function mountBridged(...texts: string[]): Promise<BridgedDocument> {
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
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
        onChromeSource={(given) => (handed = given)}
        onChromeRequest={(request) => requests.push(request)}
      />
    </div>,
  );
  const [editor, source] = await vi.waitFor(() => {
    if (!ready || !handed) throw new Error('the editor is not ready');
    return [ready, handed] as const;
  });
  const held: (() => void)[] = [];
  const emitted: ContentSnapshot[] = [];
  const bridge = createContentBridge(editor, {
    source,
    emit: (snapshot) => emitted.push(snapshot),
    frame: (callback) => held.push(callback),
  });
  return {
    editor,
    bridge,
    requests,
    blockMenu: () => {
      for (const callback of held.splice(0)) callback();
      return emitted.at(-1)?.blockMenu ?? [];
    },
    texts: () => (editor.getJSON().content ?? []).map((block) => block.content?.[0]?.text ?? ''),
  };
}

describe('an editor whose chrome a host draws', () => {
  it.each([
    ['document', mountDocument],
    ['email', mountEmail.bind(null, 'host')],
  ])('asks the host for the block menu on a tap of the grip, in the %s editor', async (_, mount) => {
    const { requests } = await mount();

    const grip = await tapGripOf('Hello');

    await vi.waitFor(() =>
      expect(requests.at(-1)).toEqual({
        type: 'block-menu',
        pos: 0,
        rect: { x: grip.x, y: grip.y, width: grip.width, height: grip.height },
      }),
    );
    await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
  });

  it("lists the block menu's actions on the block whose grip was tapped, with whether each can run", async () => {
    const bridged = await mountBridged('first', 'second');

    await tapGripOf('first');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-menu', pos: 0 }));

    const menu = bridged.blockMenu();
    const byId = (id: string) => menu.find((item) => item.id === id);
    expect(byId('turn-into-text')).toMatchObject({ group: 'Turn into', active: true, can: true });
    expect(byId('turn-into-heading-1')).toMatchObject({ group: 'Turn into', active: false, can: true });
    expect(byId('duplicate')).toMatchObject({ label: 'Duplicate', can: true });
    expect(byId('move-up')).toMatchObject({ label: 'Move up', can: false });
    expect(byId('move-down')).toMatchObject({ label: 'Move down', can: true });
    expect(byId('delete')).toMatchObject({ label: 'Delete', destructive: true, separatorBefore: true, can: true });
  });

  it('runs the block menu item the host names by id, with its own arguments', async () => {
    const bridged = await mountBridged('first', 'second', 'third');
    await tapGripOf('first');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-menu' }));

    expect(bridged.bridge.run({ name: 'runBlockMenuItem', args: { id: 'move-down' } })).toBe(true);

    expect(bridged.texts()).toEqual(['second', 'first', 'third']);
  });

  it.each([
    ['no arguments', undefined],
    ['an id that is no string', { id: 7 }],
    ['arguments of its own beside the id', { id: 'move-down', args: { direction: 'up' } }],
    ['a bare id', 'move-down'],
    ['a list', ['move-down']],
    ['the name of a command the menu offers no item by', { id: 'duplicateBlock' }],
    ['the id of an item that cannot run', { id: 'move-up' }],
  ])('refuses to run a block menu item given %s', async (_, args) => {
    const bridged = await mountBridged('first', 'second');
    await tapGripOf('first');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-menu' }));

    expect(bridged.bridge.run({ name: 'runBlockMenuItem', args })).toBe(false);

    expect(bridged.texts()).toEqual(['first', 'second']);
  });
});
