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
import { section } from '../document/features/section/index';
import { standardKit } from '../document/features/standard/index';
import { table } from '../document/features/table/index';
import { DocumentEditor } from '../document/react/document-editor';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentBridge, type ContentSnapshot } from './content-bridge';
import type { ChromeRequest, ContentRect } from './protocol';
import { engineOf } from './request-rect';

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
        features={[standardKit(), image(), table(), codeBlock(), columns(), section()]}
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

/** A table of one row, its cells reading `first` and `second`. */
const tableOf = (first: string, second: string): NodeJSON => ({
  type: 'table',
  content: [{ type: 'tableRow', content: [cell(first), cell(second)] }],
});

/** The engine's view of `editor`, which a spec drives where no author's gesture reaches. */
function engine(editor: IEditor) {
  const found = engineOf(editor);
  if (!found) throw new Error('the editor draws no engine');
  return found;
}

/** Picks the block at `pos` whole by its grip, beside the line reading `text`, as the author does. */
async function pickWhole(bridged: BridgedDocument, text: string, pos: number): Promise<void> {
  await userEvent.hover(page.getByRole('textbox').getByText(text, { exact: true }));
  const grip = page.getByRole('button', { name: 'Block handle' });
  await expect.element(grip).toBeVisible();
  await userEvent.click(grip);
  await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'block-menu', pos }));
}

/** The ids of the toolbar's items in `snapshot`. */
const toolbarIdsOf = (snapshot: ContentSnapshot): string[] => snapshot.toolbarItems.map(({ id }) => id);

/** The rect `element` is drawn at in the page. */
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

describe('the block a host lays out, in an editor whose chrome a host draws', () => {
  it('names an image picked whole, at its rect, and draws no web toolbar', async () => {
    const bridged = await mountBridged([line('before'), halfImage]);

    await selectImage();

    const pos = 'before'.length + 2;
    const drawn = engine(bridged.editor).view.nodeDOM(pos) as HTMLElement;
    await vi.waitFor(() =>
      expect(bridged.snapshot().layout).toEqual({ pos, type: 'image', kind: 'image', rect: rectOf(drawn), width: 0.5 }),
    );
    expect(toolbarIdsOf(bridged.snapshot())).toContain('layout');
    await expect.element(page.getByRole('toolbar')).not.toBeInTheDocument();
    expect(bridged.requests).toEqual([]);
  });

  it('names a code block selected whole', async () => {
    const bridged = await mountBridged([
      line('before'),
      { type: 'codeBlock', attrs: { language: 'text', code: 'let one = 1;' } },
    ]);

    await caretAfter('before');
    await userEvent.keyboard('{ArrowDown}');

    await vi.waitFor(() =>
      expect(bridged.snapshot().layout).toMatchObject({ pos: 'before'.length + 2, type: 'codeBlock', kind: 'code' }),
    );
  });

  it('names the table the caret is in, and no block outside it', async () => {
    const bridged = await mountBridged([line('before'), tableOf('c1', 'd1')]);

    await caretIn('c1');
    await vi.waitFor(() =>
      expect(bridged.snapshot().layout).toMatchObject({ pos: 'before'.length + 2, type: 'table', kind: 'table' }),
    );

    await caretAfter('before');
    await vi.waitFor(() => expect(bridged.snapshot().layout).toBeNull());
    expect(toolbarIdsOf(bridged.snapshot())).not.toContain('layout');
  });

  it("names the section again as the caret leaves a table inside it for the section's text", async () => {
    const bridged = await mountBridged([{ type: 'section', content: [line('intro'), tableOf('c1', 'd1')] }]);

    await caretIn('intro');
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ pos: 0, kind: 'section' }));
    await caretIn('c1');
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ kind: 'table' }));

    await caretIn('intro');

    await vi.waitFor(() =>
      expect(bridged.snapshot().layout).toMatchObject({ pos: 0, type: 'section', kind: 'section' }),
    );
    expect(toolbarIdsOf(bridged.snapshot())).toContain('layout');
  });

  it('names no block once the table picked whole is deleted', async () => {
    const bridged = await mountBridged([line('before'), tableOf('c1', 'd1'), line('after')]);
    const pos = 'before'.length + 2;
    await pickWhole(bridged, 'c1', pos);
    expect(bridged.snapshot().layout).toMatchObject({ pos, kind: 'table' });

    expect(bridged.bridge.run({ name: 'runBlockMenuItem', args: { id: 'delete' } })).toBe(true);

    const after = bridged.snapshot();
    expect(after.doc.content?.map(({ type }) => type)).toEqual(['paragraph', 'paragraph']);
    expect(after.layout).toBeNull();
    expect(toolbarIdsOf(after)).not.toContain('layout');
  });

  it('names the section once the table the caret was in is deleted from it', async () => {
    const bridged = await mountBridged([{ type: 'section', content: [tableOf('c1', 'd1'), line('after')] }]);
    await caretIn('c1');
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ pos: 1, kind: 'table' }));
    const size = engine(bridged.editor).state.doc.nodeAt(1)?.nodeSize ?? 0;

    expect(bridged.editor.run('deleteRange', { from: 1, to: 1 + size })).toBe(true);

    const after = bridged.snapshot();
    expect(after.doc.content?.[0]?.content?.map(({ type }) => type)).toEqual(['paragraph']);
    // The caret goes on into the paragraph that takes the table's place, which the section holds.
    expect(after.selection.from).toBeGreaterThan(1);
    expect(after.layout).toMatchObject({ pos: 0, type: 'section', kind: 'section' });
  });

  it('names no block once the table just inserted is undone', async () => {
    const bridged = await mountBridged([line('before')]);
    await caretAfter('before');
    expect(bridged.editor.run('insertTable')).toBe(true);
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ kind: 'table' }));

    bridged.editor.run('undo');

    await vi.waitFor(() => expect(bridged.snapshot().layout).toBeNull());
    expect(toolbarIdsOf(bridged.snapshot())).not.toContain('layout');
  });

  it("keeps naming the block as a host's panel takes the focus and the page's selection", async () => {
    const bridged = await mountBridged([line('before'), tableOf('c1', 'd1')]);
    await caretIn('c1');
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ type: 'table' }));

    // As a sheet drawn in the same page does: the focus and the page's selection go to its own element.
    const outside = page.getByRole('button', { name: 'Outside the editor' }).element();
    window.getSelection()?.selectAllChildren(outside);
    (outside as HTMLElement).focus();
    await new Promise((settled) => setTimeout(settled, 100));

    expect(bridged.snapshot().layout).toMatchObject({ type: 'table' });
    expect(toolbarIdsOf(bridged.snapshot())).toContain('layout');
  });

  it('reads which layout choices the block can take only while the layout panel is open', async () => {
    const bridged = await mountBridged([line('before'), halfImage]);
    await selectImage();
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ kind: 'image' }));
    expect(bridged.snapshot().can['setBlockLayout:align:center']).toBe(false);
    expect(bridged.snapshot().can['setBlockLayout:spaceAfter:large']).toBe(false);

    expect(bridged.bridge.run({ name: 'setLayoutPanel', args: { open: true } })).toBe(true);
    const open = bridged.snapshot();
    expect(open.can['setBlockLayout:align:center']).toBe(true);
    expect(open.can['setBlockLayout:width:full']).toBe(true);
    expect(open.can['setBlockLayout:spaceAfter:large']).toBe(true);
    expect(open.can['setTableLayout:reset']).toBe(false);
    expect(open.can['setColumnsLayout:ratio:2,1']).toBe(false);
    expect(open.can['setSectionLayout:padding:large']).toBe(false);

    expect(bridged.bridge.run({ name: 'setLayoutPanel', args: { open: false } })).toBe(true);
    expect(bridged.snapshot().can['setBlockLayout:align:center']).toBe(false);
    expect(bridged.bridge.run({ name: 'setLayoutPanel', args: { open: 'yes' } })).toBe(false);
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
    bridged.bridge.run({ name: 'setLayoutPanel', args: { open: true } });

    await caretAfter('left');
    await vi.waitFor(() => expect(bridged.snapshot().layout).toMatchObject({ kind: 'columns' }));

    const shown = bridged.snapshot();
    expect(shown.layout).toMatchObject({ type: 'columns', columns: { ratio: [1, 1] } });
    expect(shown.can['setColumnsLayout:ratio:2,1']).toBe(true);
    expect(shown.can['setColumnsLayout:ratio:2,1,1']).toBe(false);
    expect(shown.can['setColumnsLayout:lanes:3']).toBe(true);
    expect(shown.can['setColumnsLayout:valign:center']).toBe(true);
    expect(shown.can['setBlockLayout:align:center']).toBe(false);
  });
});
