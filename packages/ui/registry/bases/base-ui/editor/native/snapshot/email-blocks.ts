import type { EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import { engineOf } from '../request-rect';
import type { SnapshotProducer } from './snapshot-context';

/** The blocks last read for each editor, by the document they were read at; a selection move reads none again. */
const read = new WeakMap<object, { doc: unknown; blocks: EditorEmailBlock[] | null }>();

/**
 * An email's blocks as the editor last reported them through `onChange`, or loaded them from a host's value; null in
 * an editor whose value is no list of blocks. The source copies them on each read, so they are read again only once
 * the document changed.
 */
export const emailBlocksOf: SnapshotProducer<EditorEmailBlock[] | null> = ({ editor, source }) => {
  const doc = engineOf(editor)?.state.doc;
  const last = read.get(editor);
  if (doc !== undefined && last?.doc === doc) return last.blocks;
  const value = source.value();
  // The source's value is the email's own blocks, copied through JSON, so it is no less than a list of them.
  const blocks = Array.isArray(value) ? (value as unknown as EditorEmailBlock[]) : null;
  if (doc !== undefined) read.set(editor, { doc, blocks });
  return blocks;
};
