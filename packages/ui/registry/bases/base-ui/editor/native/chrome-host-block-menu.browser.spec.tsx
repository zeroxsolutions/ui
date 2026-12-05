import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { IEditor, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { mountDocument, mountEmail } from '../../../../../test/chrome-host.testing';
import { standardKit } from '../document/features/standard/index';
import { table } from '../document/features/table/index';
import { DocumentEditor } from '../document/react/document-editor';
import { EmailEditor } from '../profiles/email/email-editor';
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
  /** The names of the commands whose `can` was read since the last call. */
  asked(): string[];
}

/**
 * Mounts a Document Editor whose chrome a host draws, on a line for each of `texts`, and starts a bridge on it with
 * the source the editor hands.
 */
async function mountBridged(...texts: string[]): Promise<BridgedDocument> {
  return mountBridgedOn(texts.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })));
}

/** As `mountBridged`, on the blocks `content` holds, with the features of a table besides the standard ones. */
async function mountBridgedOn(content: NodeJSON[]): Promise<BridgedDocument> {
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  const requests: ChromeRequest[] = [];
  await render(
    <div className="style-nova" style={{ padding: '0 80px' }}>
      <DocumentEditor
        chrome="host"
        features={[standardKit(), table()]}
        content={{ type: 'doc', content }}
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
  const asked: string[] = [];
  const can = editor.can.bind(editor);
  editor.can = (name, args) => {
    asked.push(name);
    return can(name, args);
  };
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
    asked: () => asked.splice(0),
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

  it("sends the picked table's own position on a tap of the grip beside its first line", async () => {
    const line = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] });
    const bridged = await mountBridgedOn([
      line('before'),
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [line('c1')] },
              { type: 'tableCell', content: [line('d1')] },
            ],
          },
        ],
      },
      line('after'),
    ]);

    await tapGripOf('c1');

    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-menu' }));
    // The table follows the paragraph `before`, whose size is its text and its two ends.
    expect(bridged.requests.at(-1)).toMatchObject({ pos: 'before'.length + 2 });
  });

  it('sends no block menu and reads no item of it while no block menu is open, until the host dismisses it', async () => {
    const bridged = await mountBridged('first', 'second');
    const items = ['moveBlock', 'duplicateBlock', 'turnBlockInto'];
    await userEvent.click(page.getByRole('textbox').getByText('first'));
    expect(bridged.blockMenu()).toEqual([]);
    expect(bridged.asked().filter((name) => items.includes(name))).toEqual([]);

    await tapGripOf('first');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-menu' }));
    expect(bridged.blockMenu().map(({ id }) => id)).toContain('move-down');

    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'block-menu' } })).toBe(true);
    bridged.asked();
    expect(bridged.blockMenu()).toEqual([]);
    expect(bridged.asked().filter((name) => items.includes(name))).toEqual([]);
    expect(bridged.bridge.run({ name: 'runBlockMenuItem', args: { id: 'move-down' } })).toBe(false);
    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'block-menu' } })).toBe(false);
    expect(bridged.texts()).toEqual(['first', 'second']);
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

  it('locked structure refuses the slash menu and the block menu', async () => {
    let ready: IEditor | null = null;
    let handed: ChromeSource | null = null;
    const requests: ChromeRequest[] = [];
    await render(
      <div className="style-nova" style={{ padding: '0 80px' }}>
        <EmailEditor
          chrome="host"
          structure="locked"
          profile={emailProfile({ variables: [] })}
          value={[
            { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text: 'first' } },
            { id: 'p2', key: 'p2', type: 'paragraph', attributes: {}, content: { text: 'second' } },
          ]}
          label="Body"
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
    createContentBridge(editor, {
      source,
      emit: (snapshot) => emitted.push(snapshot),
      frame: (callback) => held.push(callback),
    });

    await userEvent.click(page.getByRole('textbox').getByText('first'));
    await userEvent.keyboard('{End}/');
    await expect.element(page.getByRole('textbox').getByText('first/')).toBeVisible();
    await userEvent.hover(page.getByRole('textbox').getByText('first/'));
    // A locked email may draw no grip at all; where it draws one, a tap of it is what a person would try.
    const grip = document.querySelector<HTMLElement>('[aria-label="Block handle"]');
    if (grip !== null && grip.getBoundingClientRect().width > 0) await userEvent.click(grip);
    for (const callback of held.splice(0)) callback();

    expect(requests.filter(({ type }) => type === 'slash' || type === 'block-menu')).toEqual([]);
    expect(emitted.at(-1)?.blockMenu.filter(({ can }) => can)).toEqual([]);
  });
});
