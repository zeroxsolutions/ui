import { facadeFor, type Editor, type EngineHandle } from '@zeroxsolutions/editor-core/document/advanced';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ContentRect } from './protocol';

/** The rect a request carries for the caret, or null where the editor cannot place it. */
export function caretRectOf(editor: IEditor): ContentRect | null {
  const caret = editor.caretRect();
  if (!caret) return null;
  return { x: caret.left, y: caret.top, width: caret.right - caret.left, height: caret.bottom - caret.top };
}

/** The rect a request carries for the block at `pos`, or null where the content draws no element for it. */
export function blockRectOf(editor: IEditor, pos: number): ContentRect | null {
  const drawn = engineOf(editor)?.view.nodeDOM(pos);
  if (!(drawn instanceof HTMLElement)) return null;
  const { x, y, width, height } = drawn.getBoundingClientRect();
  return { x, y, width, height };
}

/**
 * The position of the block the grip picked: the selected node, or the table a table's plugin selected the cells of
 * in its place. Null where the selection is neither.
 */
export function pickedBlockOf(editor: IEditor): number | null {
  const selection = engineOf(editor)?.state.selection;
  if (selection === undefined) return null;
  if ('node' in selection) return selection.from;
  const { $from } = selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if ($from.node(depth).type.spec.tableRole === 'table') return $from.before(depth);
  }
  return null;
}

/** The engine behind `editor`, which Tiptap hangs on the element of the view it draws; undefined before it draws. */
export function engineOf(editor: IEditor): Editor | undefined {
  for (const element of document.querySelectorAll<HTMLElement & { editor?: Editor }>('.ProseMirror')) {
    const engine = element.editor;
    if (engine && facadeFor(engine as unknown as EngineHandle) === editor) return engine;
  }
  return undefined;
}
