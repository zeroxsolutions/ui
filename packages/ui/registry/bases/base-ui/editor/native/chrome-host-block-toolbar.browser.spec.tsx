import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { IEditor, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { caretAfter } from '../../../../../test/chrome-host.testing';
import { codeBlock } from '../document/features/code-block/index';
import { columns } from '../document/features/columns/index';
import { image } from '../document/features/image/index';
import { standardKit } from '../document/features/standard/index';
import { table } from '../document/features/table/index';
import { DocumentEditor } from '../document/react/document-editor';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentBridge, type ContentSnapshot } from './content-bridge';
import type { ChromeRequest, ContentRect } from './protocol';

const line = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] });

/** An image with no address, drawn at half its line. */
const halfImage: NodeJSON = { type: 'image', attrs: { src: '', width: 0.5 } };

const cell = (text: string): NodeJSON => ({ type: 'tableCell', content: [line(text)] });

interface BridgedDocument {
  editor: IEditor;
  bridge: ContentBridge;
  requests: ChromeRequest[];
  /** The snapshot the content last sent, after running the frames it asked for. */
  snapshot(): ContentSnapshot;
}

/** Mounts a Document Editor whose chrome a host draws, on `content`, and starts a bridge on it. */
async function mountBridged(content: NodeJSON[]): Promise<BridgedDocument> {
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  const requests: ChromeRequest[] = [];
  await render(
    <div className="style-nova" style={{ padding: '0 80px' }}>
      <DocumentEditor
        chrome="host"
        features={[standardKit(), image(), table(), codeBlock(), columns()]}
        content={{ type: 'doc', content }}
        onReady={(editor) => (ready = editor)}
        onChromeSource={(given) => (handed = given)}
        onChromeRequest={(request) => requests.push(request)}
      />
      {/* What a host's panel is to the content: somewhere else the focus goes. */}
      <button type="button">Outside the editor</button>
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
    snapshot: () => {
      for (const callback of held.splice(0)) callback();
      const last = emitted.at(-1);
      if (!last) throw new Error('the content sent no snapshot');
      return last;
    },
  };
}

/** The rect a request carries for `element`. */
function rectOf(element: Element): ContentRect {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

/** Puts the caret in the line reading `text`, as a tap on it does; past its end a table's border handle sits. */
async function caretIn(text: string): Promise<void> {
  await userEvent.click(page.getByRole('textbox').getByText(text, { exact: true }));
}

/** Selects the image with no address, as a tap on it does. */
async function selectImage(): Promise<void> {
  await userEvent.click(page.getByText('Empty image'), { position: { x: 4, y: 4 } });
}

describe("a block's toolbar in an editor whose chrome a host draws", () => {
  it('asks the host for the block toolbar when an image is selected', async () => {
    const { requests } = await mountBridged([line('before'), halfImage]);

    await selectImage();

    const frame = (page.getByText('Empty image').element() as HTMLElement).closest('[data-slot="block-layout"]');
    if (!frame) throw new Error('the image is drawn in no layout frame');
    await vi.waitFor(() =>
      expect(requests.at(-1)).toEqual({
        type: 'block-toolbar',
        pos: 'before'.length + 2,
        kind: 'image',
        rect: rectOf(frame),
      }),
    );
    await expect.element(page.getByRole('toolbar')).not.toBeInTheDocument();
  });

  it('asks the host for the block toolbar when a code block is selected', async () => {
    const { requests } = await mountBridged([
      line('before'),
      { type: 'codeBlock', attrs: { language: 'text', code: 'let one = 1;' } },
    ]);

    await caretAfter('before');
    await userEvent.keyboard('{ArrowDown}');

    await vi.waitFor(() =>
      expect(requests.at(-1)).toMatchObject({ type: 'block-toolbar', pos: 'before'.length + 2, kind: 'code' }),
    );
    expect(requests.at(-1)).toHaveProperty('rect.width', expect.any(Number));
  });

  it('asks the host for the table toolbar when the caret goes into a cell', async () => {
    const { requests } = await mountBridged([
      line('before'),
      { type: 'table', content: [{ type: 'tableRow', content: [cell('c1'), cell('d1')] }] },
    ]);

    await caretIn('c1');

    await vi.waitFor(() =>
      expect(requests.at(-1)).toMatchObject({ type: 'block-toolbar', pos: 'before'.length + 2, kind: 'table' }),
    );
    await expect.element(page.getByRole('toolbar')).not.toBeInTheDocument();
  });

  it('asks once while the caret stays in the block the host dismissed, and again as it comes back', async () => {
    const bridged = await mountBridged([
      line('before'),
      { type: 'table', content: [{ type: 'tableRow', content: [cell('c1'), cell('d1')] }] },
    ]);
    await caretIn('c1');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-toolbar' }));

    // A host's panel takes the focus as it opens, and the caret stays in the cell.
    await userEvent.click(page.getByRole('button', { name: 'Outside the editor' }));
    await vi.waitFor(() => expect(bridged.editor.isFocused()).toBe(false));
    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'block-toolbar' } })).toBe(true);
    // The host gives the content its focus back as it closes a panel.
    expect(bridged.bridge.run({ name: 'focus' })).toBe(true);
    await vi.waitFor(() => expect(bridged.editor.isFocused()).toBe(true));
    await caretIn('d1');
    expect(bridged.requests.filter(({ type }) => type === 'block-toolbar')).toHaveLength(1);

    await caretAfter('before');
    await caretIn('c1');
    await vi.waitFor(() => expect(bridged.requests.filter(({ type }) => type === 'block-toolbar')).toHaveLength(2));
  });

  it('asks for no table toolbar as the grip picks the table, whose block menu the host shows', async () => {
    const bridged = await mountBridged([
      line('before'),
      { type: 'table', content: [{ type: 'tableRow', content: [cell('c1'), cell('d1')] }] },
    ]);
    await caretAfter('before');

    await userEvent.hover(page.getByRole('textbox').getByText('c1', { exact: true }));
    const grip = page.getByRole('button', { name: 'Block handle' });
    await expect.element(grip).toBeVisible();
    await userEvent.click(grip);

    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-menu' }));
    await caretIn('d1');
    expect(bridged.requests.map(({ type }) => type)).toEqual(['block-menu']);
  });

  it('offers Block settings while the caret stays in the block, and closes the request as it leaves', async () => {
    const bridged = await mountBridged([
      line('before'),
      { type: 'table', content: [{ type: 'tableRow', content: [cell('c1'), cell('d1')] }] },
    ]);
    const settings = () => bridged.snapshot().toolbarItems.find(({ id }) => id === 'layout');

    await caretIn('c1');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-toolbar', kind: 'table' }));
    expect(settings()).toMatchObject({ label: 'Block settings', can: true });
    await caretIn('d1');
    expect(bridged.snapshot().layout).toMatchObject({ type: 'table' });

    await caretAfter('before');

    await vi.waitFor(() => expect(bridged.snapshot().layout).toBeNull());
    expect(settings()).toBeUndefined();
    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'block-toolbar' } })).toBe(false);
  });

  it("keeps the request as a host's panel takes the focus and the page's selection", async () => {
    const bridged = await mountBridged([
      line('before'),
      { type: 'table', content: [{ type: 'tableRow', content: [cell('c1'), cell('d1')] }] },
    ]);
    await caretIn('c1');
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ type: 'table' }));

    // As a sheet drawn in the same page does: the focus and the page's selection go to its own element.
    const outside = page.getByRole('button', { name: 'Outside the editor' }).element();
    window.getSelection()?.selectAllChildren(outside);
    (outside as HTMLElement).focus();
    await new Promise((settled) => setTimeout(settled, 100));

    expect(bridged.snapshot().layout).toMatchObject({ type: 'table' });
    expect(bridged.snapshot().toolbarItems.map(({ id }) => id)).toContain('layout');
  });

  it('reads the layout of the block the host shows the toolbar for, only while it shows it', async () => {
    const bridged = await mountBridged([line('before'), halfImage]);
    await userEvent.click(page.getByRole('textbox').getByText('before'));
    expect(bridged.snapshot().layout).toBeNull();
    expect(bridged.snapshot().can['setBlockLayout:align:center']).toBe(false);

    await selectImage();
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-toolbar' }));

    const shown = bridged.snapshot();
    expect(shown.layout).toEqual({ pos: 'before'.length + 2, type: 'image', width: 0.5 });
    expect(shown.can['setBlockLayout:align:center']).toBe(true);
    expect(shown.can['setBlockLayout:width:full']).toBe(true);
    expect(shown.can['setBlockLayout:spaceAfter:large']).toBe(true);
    expect(shown.can['setTableLayout:reset']).toBe(false);
    expect(shown.can['setColumnsLayout:ratio:2,1']).toBe(false);
    expect(shown.can['setSectionLayout:padding:large']).toBe(false);

    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'block-toolbar' } })).toBe(true);
    expect(bridged.snapshot().layout).toBeNull();
    expect(bridged.snapshot().can['setBlockLayout:align:center']).toBe(false);
    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'block-toolbar' } })).toBe(false);
  });

  it("reads a columns block's lanes and the ratios it can take", async () => {
    const bridged = await mountBridged([
      line('before'),
      {
        type: 'columns',
        content: [
          { type: 'column', content: [line('left')] },
          { type: 'column', content: [line('right')] },
        ],
      },
    ]);

    await caretAfter('left');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-toolbar', kind: 'columns' }));

    const shown = bridged.snapshot();
    expect(shown.layout).toMatchObject({ type: 'columns', columns: { ratio: [1, 1] } });
    expect(shown.can['setColumnsLayout:ratio:2,1']).toBe(true);
    expect(shown.can['setColumnsLayout:ratio:2,1,1']).toBe(false);
    expect(shown.can['setColumnsLayout:lanes:3']).toBe(true);
    expect(shown.can['setColumnsLayout:valign:center']).toBe(true);
    expect(shown.can['setBlockLayout:align:center']).toBe(false);
  });
});
