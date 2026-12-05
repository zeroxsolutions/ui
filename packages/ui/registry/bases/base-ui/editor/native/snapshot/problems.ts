import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ProfileProblem } from '@zeroxsolutions/editor-core/profiles/index';
import type { SnapshotProducer } from './snapshot-context';

/** The profile's problems as the editor last read them; none in the Document Editor. */
export const problemsOf: SnapshotProducer<readonly ProfileProblem[]> = ({ source }) => source.problems();

/** Who hears that an editor read its problems again, which a snapshot then carries. */
const listeners = new WeakMap<IEditor, Set<() => void>>();

/**
 * Calls `listener` each time `editor` reads a new list of problems, which happens a while after the edit that caused
 * it, with no transaction of its own; answers the call that stops it.
 */
export function onProblemsChange(editor: IEditor, listener: () => void): () => void {
  let set = listeners.get(editor);
  if (set === undefined) {
    set = new Set();
    listeners.set(editor, set);
  }
  set.add(listener);
  return () => set.delete(listener);
}

/** Tells whoever listens on `editor` that its problems changed. */
export function announceProblems(editor: IEditor): void {
  for (const listener of listeners.get(editor) ?? []) listener();
}
