import { history } from '@tiptap/pm/history';
import { NodeSelection } from '@tiptap/pm/state';
import { z } from 'zod';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Extension, type Editor } from '../../advanced.js';
import { createDocumentEditor } from '../create-document-editor.js';
import type { EditorFeature, IEditor, NodeJSON } from '../types/index.js';

const note: EditorFeature = {
  id: 'note',
  nodes: [
    {
      name: 'note',
      group: 'block',
      content: 'inline*',
      attrs: z.object({ id: z.string().nullable().default(null), key: z.string().nullable().default(null) }),
    },
  ],
};

// Stands in for a mention: an inline atom whose `id` names the person it points at.
const person: EditorFeature = {
  id: 'person',
  nodes: [{ name: 'person', group: 'inline', atom: true, attrs: z.object({ id: z.string() }) }],
};

// Stand in for the document's lists, its image and a lane, so Turn into has a list item, a block of no text and
// a parent that refuses a list to act on.
const lists: EditorFeature = {
  id: 'lists',
  nodes: [
    { name: 'bulletList', group: 'block', content: 'listItem+' },
    { name: 'orderedList', group: 'block', content: 'listItem+' },
    { name: 'listItem', content: 'paragraph+' },
    { name: 'image', group: 'block', atom: true },
    { name: 'lane', group: 'block', content: 'paragraph+', container: true },
  ],
};

// Stands in for a text alignment a feature adds to the document's lines, as the block layout does.
const aligned: EditorFeature = {
  id: 'aligned',
  advanced: {
    engineExtensions: [
      Extension.create({
        name: 'aligned',
        addGlobalAttributes: () => [{ types: ['paragraph'], attributes: { textAlign: { default: null } } }],
      }),
    ],
  },
};

function noteBlock(text: string, id: string, key: string): NodeJSON {
  return { type: 'note', attrs: { id, key }, content: [{ type: 'text', text }] };
}

const mounted: IEditor[] = [];
afterEach(() => {
  for (const editor of mounted.splice(0)) editor.destroy();
});

/** Mounts the document and selects its block at `index` as a whole, as the grip does; with `item`, that block's
 *  child at `item`, as the grip beside a list item does. */
function mountSelecting(content: NodeJSON[], index: number, item?: number, extra: EditorFeature[] = []): IEditor {
  let engine: Editor | undefined;
  const element = document.createElement('div');
  document.body.append(element);
  const editor = createDocumentEditor({
    features: [note, person, lists, aligned, ...extra],
    content: { type: 'doc', content },
    element,
    onEngine: (raw) => {
      engine = raw as Editor;
    },
  });
  mounted.push(editor);
  const { doc, tr } = engine!.state;
  let pos = 0;
  for (let at = 0; at < index; at += 1) pos += doc.child(at).nodeSize;
  if (item !== undefined) {
    pos += 1;
    for (let at = 0; at < item; at += 1) pos += doc.child(index).child(at).nodeSize;
  }
  engine!.view.dispatch(tr.setSelection(NodeSelection.create(doc, pos)));
  return editor;
}

const blocksOf = (editor: IEditor) =>
  (editor.getJSON().content ?? []).map((block) => ({
    text: block.content?.[0]?.text,
    attrs: block.attrs as { id: string | null; key: string | null },
  }));

describe('duplicateBlock', () => {
  it('puts a copy below the selected block with its id null', () => {
    const editor = mountSelecting([noteBlock('a', 'host-a', 'k-a'), noteBlock('b', 'host-b', 'k-b')], 0);
    expect(editor.run('duplicateBlock')).toBe(true);
    const blocks = blocksOf(editor);
    expect(blocks.map((block) => block.text)).toEqual(['a', 'a', 'b']);
    expect(blocks[0].attrs.id).toBe('host-a');
    expect(blocks[1].attrs.id).toBeNull();
  });

  it('keeps the id of a mention inside the copied block', () => {
    const block: NodeJSON = {
      type: 'note',
      attrs: { id: 'host-a', key: 'k-a' },
      content: [
        { type: 'text', text: 'hi ' },
        { type: 'person', attrs: { id: 'person-1' } },
      ],
    };
    const editor = mountSelecting([block], 0);
    expect(editor.run('duplicateBlock')).toBe(true);
    const copy = editor.getJSON().content?.[1];
    expect(copy?.attrs?.id).toBeNull();
    expect(copy?.content?.[1]).toMatchObject({ type: 'person', attrs: { id: 'person-1' } });
  });
});

describe('deleteBlock', () => {
  it('removes the selected block only', () => {
    const editor = mountSelecting([noteBlock('a', 'host-a', 'k-a'), noteBlock('b', 'host-b', 'k-b')], 1);
    expect(editor.run('deleteBlock')).toBe(true);
    expect(blocksOf(editor).map((block) => block.text)).toEqual(['a']);
  });
});

const paragraph = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] });

describe('moveBlock', () => {
  const textsOf = (blocks: NodeJSON[] | undefined) => (blocks ?? []).map((block) => block.content?.[0]?.text);

  it('moves a top-level block above its previous sibling', () => {
    const editor = mountSelecting(
      [noteBlock('a', 'host-a', 'k-a'), noteBlock('b', 'host-b', 'k-b'), noteBlock('c', 'host-c', 'k-c')],
      1,
    );

    expect(editor.run('moveBlock', { direction: 'up' })).toBe(true);

    expect(blocksOf(editor).map((block) => [block.text, block.attrs.id])).toEqual([
      ['b', 'host-b'],
      ['a', 'host-a'],
      ['c', 'host-c'],
    ]);
  });

  it('refuses to move the first block up', () => {
    const editor = mountSelecting([noteBlock('a', 'host-a', 'k-a'), noteBlock('b', 'host-b', 'k-b')], 0);

    expect(editor.can('moveBlock', { direction: 'up' })).toBe(false);
    expect(editor.run('moveBlock', { direction: 'up' })).toBe(false);
    expect(blocksOf(editor).map((block) => block.text)).toEqual(['a', 'b']);
    expect(editor.can('moveBlock', { direction: 'down' })).toBe(true);
  });

  it('moves a block inside a column within its column only', () => {
    const editor = mountSelecting(
      [paragraph('above'), { type: 'lane', content: [paragraph('a'), paragraph('b')] }, paragraph('below')],
      1,
      0,
    );

    expect(editor.can('moveBlock', { direction: 'up' })).toBe(false);
    expect(editor.run('moveBlock', { direction: 'down' })).toBe(true);

    const content = editor.getJSON().content;
    expect(textsOf(content?.[1]?.content)).toEqual(['b', 'a']);
    expect(content?.map((block) => block.type)).toEqual(['paragraph', 'lane', 'paragraph']);
    // The moved block stays picked, and is now the last of its lane.
    expect(editor.can('moveBlock', { direction: 'down' })).toBe(false);
    expect(editor.can('moveBlock', { direction: 'up' })).toBe(true);
  });

  it('is one undo step', () => {
    const editor = mountSelecting(
      [noteBlock('a', 'host-a', 'k-a'), noteBlock('b', 'host-b', 'k-b'), noteBlock('c', 'host-c', 'k-c')],
      0,
      undefined,
      [{ id: 'history', advanced: { prosePlugins: [history()] } }],
    );
    const before = editor.getJSON();

    expect(editor.run('moveBlock', { direction: 'down' })).toBe(true);
    expect(blocksOf(editor).map((block) => block.text)).toEqual(['b', 'a', 'c']);

    expect(editor.run('undo')).toBe(true);
    expect(editor.getJSON()).toEqual(before);
    expect(editor.can('undo')).toBe(false);
  });
});
const listOf = (type: string, ...texts: string[]): NodeJSON => ({
  type,
  content: texts.map((text) => ({ type: 'listItem', content: [paragraph(text)] })),
});

/** Each top-level block as its type and the text of its lines. */
const shapeOf = (editor: IEditor) =>
  (editor.getJSON().content ?? []).map((block) =>
    block.type === 'paragraph'
      ? `paragraph:${block.content?.[0]?.text}`
      : `${block.type}:${(block.content ?? []).map((item) => item.content?.[0]?.content?.[0]?.text).join(',')}`,
  );

describe('a list item selected on its own', () => {
  it('leaves its list as a paragraph between the items before and after it', () => {
    const editor = mountSelecting([listOf('bulletList', 'a', 'b', 'c')], 0, 1);
    expect(editor.run('turnBlockInto', { name: 'paragraph' })).toBe(true);
    expect(shapeOf(editor)).toEqual(['bulletList:a', 'paragraph:b', 'bulletList:c']);
  });

  it('moves into a list of the other type, the items around it staying where they are', () => {
    const editor = mountSelecting([listOf('bulletList', 'a', 'b', 'c')], 0, 2);
    expect(editor.run('turnBlockInto', { name: 'orderedList' })).toBe(true);
    expect(shapeOf(editor)).toEqual(['bulletList:a,b', 'orderedList:c']);
  });

  it('cannot turn into the list type it is already in, so a menu leaves that choice out', () => {
    for (const item of [0, 1]) {
      const editor = mountSelecting([listOf('bulletList', 'a', 'b')], 0, item);
      expect(editor.can('turnBlockInto', { name: 'bulletList' })).toBe(false);
      expect(editor.run('turnBlockInto', { name: 'bulletList' })).toBe(false);
    }
    const alone = mountSelecting([listOf('bulletList', 'a')], 0, 0);
    expect(alone.can('turnBlockInto', { name: 'bulletList' })).toBe(false);
    expect(alone.can('turnBlockInto', { name: 'orderedList' })).toBe(true);
  });

  it('is deleted alone, the rest of its list kept', () => {
    const editor = mountSelecting([listOf('bulletList', 'a', 'b', 'c')], 0, 2);
    expect(editor.run('deleteBlock')).toBe(true);
    expect(shapeOf(editor)).toEqual(['bulletList:a,b']);
  });

  it('is duplicated inside its list', () => {
    const editor = mountSelecting([listOf('bulletList', 'a', 'b')], 0, 0);
    expect(editor.run('duplicateBlock')).toBe(true);
    expect(shapeOf(editor)).toEqual(['bulletList:a,a,b']);
  });
});

describe('turnBlockInto on a block whose parent holds only paragraphs', () => {
  it('cannot turn it into a list, so a menu leaves that choice out', () => {
    const editor = mountSelecting([{ type: 'lane', content: [paragraph('a'), paragraph('b')] }], 0, 1);
    expect(editor.can('turnBlockInto', { name: 'bulletList' })).toBe(false);
    expect(editor.run('turnBlockInto', { name: 'bulletList' })).toBe(false);
    expect(editor.can('turnBlockInto', { name: 'paragraph' })).toBe(true);
  });
});

describe('turnBlockInto on a block of no text', () => {
  it('cannot run, so a menu leaves it out', () => {
    const editor = mountSelecting([{ type: 'image' }, paragraph('a')], 0);
    expect(editor.can('turnBlockInto', { name: 'paragraph' })).toBe(false);
    expect(editor.run('turnBlockInto', { name: 'paragraph' })).toBe(false);
    expect(shapeOf(editor)).toEqual(['image:', 'paragraph:a']);
  });
});

describe('turnBlockInto on an aligned line', () => {
  const centred = (text: string): NodeJSON => ({ ...paragraph(text), attrs: { textAlign: 'center' } });
  const alignOf = (line: NodeJSON | undefined) => line?.attrs?.textAlign;

  it('keeps the alignment on the line inside the list it becomes', () => {
    const editor = mountSelecting([centred('a')], 0);
    expect(editor.run('turnBlockInto', { name: 'bulletList' })).toBe(true);
    const list = editor.getJSON().content?.[0];
    expect(list?.type).toBe('bulletList');
    expect(alignOf(list?.content?.[0]?.content?.[0])).toBe('center');
  });

  it('keeps the alignment of each line of a list turned into paragraphs', () => {
    const editor = mountSelecting(
      [
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [centred('a')] },
            { type: 'listItem', content: [paragraph('b')] },
          ],
        },
      ],
      0,
    );
    expect(editor.run('turnBlockInto', { name: 'paragraph' })).toBe(true);
    expect((editor.getJSON().content ?? []).map(alignOf)).toEqual(['center', null]);
  });
});

describe('undo and redo', () => {
  // jsdom lays nothing out, and its Range has no rects, so ProseMirror's scroll to a focused selection throws.
  const { getClientRects, getBoundingClientRect } = Range.prototype;
  beforeEach(() => {
    Range.prototype.getClientRects = () => document.createElement('span').getClientRects();
    Range.prototype.getBoundingClientRect = () => new DOMRect();
  });
  afterEach(() => {
    Range.prototype.getClientRects = getClientRects;
    Range.prototype.getBoundingClientRect = getBoundingClientRect;
  });

  it('take back an edit and put it again, each saying whether it can run', () => {
    let engine: Editor | undefined;
    const element = document.createElement('div');
    document.body.append(element);
    const editor = createDocumentEditor({
      features: [{ id: 'history', advanced: { prosePlugins: [history()] } }],
      content: { type: 'doc', content: [paragraph('a')] },
      element,
      onEngine: (raw) => {
        engine = raw as Editor;
      },
    });
    mounted.push(editor);
    expect(editor.can('undo')).toBe(false);

    engine!.commands.setTextSelection(2);
    engine!.commands.insertContent('b');
    expect(editor.getText()).toBe('ab');
    expect(editor.can('undo')).toBe(true);
    expect(editor.can('redo')).toBe(false);

    expect(editor.run('undo')).toBe(true);
    expect(editor.getText()).toBe('a');
    expect(editor.can('redo')).toBe(true);

    expect(editor.run('redo')).toBe(true);
    expect(editor.getText()).toBe('ab');
  });

  it('take the focus as the other commands do, so a toolbar pressed after a blur keeps the keyboard up', async () => {
    let engine: Editor | undefined;
    const element = document.createElement('div');
    document.body.append(element);
    const editor = createDocumentEditor({
      features: [{ id: 'history', advanced: { prosePlugins: [history()] } }],
      content: { type: 'doc', content: [paragraph('a')] },
      element,
      onEngine: (raw) => {
        engine = raw as Editor;
      },
    });
    mounted.push(editor);
    engine!.commands.setTextSelection(2);
    engine!.commands.insertContent('b');

    editor.run('blur');
    expect(editor.run('undo')).toBe(true);
    await expect.poll(() => editor.isFocused()).toBe(true);

    editor.run('blur');
    expect(editor.run('redo')).toBe(true);
    await expect.poll(() => editor.isFocused()).toBe(true);
    expect(editor.getText()).toBe('ab');
  });
});

describe('toggleMark', () => {
  it('cannot run for a mark the schema lacks, so a chrome asking about it reads false', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const editor = createDocumentEditor({ content: { type: 'doc', content: [paragraph('a')] }, element });
    mounted.push(editor);

    expect(editor.can('toggleMark', { name: 'subscript' })).toBe(false);
  });
});
