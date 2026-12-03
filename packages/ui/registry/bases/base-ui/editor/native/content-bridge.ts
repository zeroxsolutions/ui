import type { Delta, DocJSON, EditorSelection, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { CHROME_COMMANDS } from './chrome-commands';
import type { ChromeSource } from './chrome-source';
import type { ChromeCommand } from './protocol';

/** The editor's state as a host's chrome reads it, sent across the WebView at most once a frame. */
export interface ContentSnapshot {
  /** Counts up from 1 with each snapshot one bridge sends. */
  revision: number;
  doc: DocJSON;
  /** Every delta `IEditor.onChange` delivered since the previous snapshot, in order; none for a selection move. */
  deltas: readonly Delta[];
  selection: EditorSelection;
  focused: boolean;
  /** Whether each `CHROME_COMMANDS` key that has an `active` holds at the caret. */
  active: Record<string, boolean>;
  /** Whether each `CHROME_COMMANDS` key can run at the caret. */
  can: Record<string, boolean>;
}

/** A content bridge's hold on its editor. */
export interface ContentBridge {
  /** Runs `command` in the editor and answers whether it applied: false, never a throw, for a name or arguments the editor refuses. */
  run(command: ChromeCommand): boolean;
  /** Stops sending snapshots, the one already asked for included. */
  dispose(): void;
}

interface ContentBridgeOptions {
  /** What the editor holds besides its `IEditor`, which the snapshot's later fields read. */
  source: ChromeSource;
  /** Sends a snapshot to the host. */
  emit(snapshot: ContentSnapshot): void;
  /** Calls `callback` before the next frame is drawn. Default: `requestAnimationFrame`. */
  frame?(callback: () => void): void;
}

/** `read()`, or false where the editor throws, as Tiptap does asking `can` of a mark its schema lacks. */
function safely(read: () => boolean): boolean {
  try {
    return read();
  } catch {
    return false;
  }
}

/**
 * Sends `editor`'s state to a host as it changes, one snapshot per frame however many transactions the frame
 * holds, and one as it starts, and runs the host's commands in it. The host owns an email's or an SMS's value
 * on the web too, so the bridge loads no value: the content applies one that is not an echo of its own.
 */
export function createContentBridge(editor: IEditor, options: ContentBridgeOptions): ContentBridge {
  const { emit, frame = (callback: () => void) => requestAnimationFrame(callback) } = options;
  let revision = 0;
  let deltas: Delta[] = [];
  let asked = false;
  let disposed = false;

  const send = () => {
    asked = false;
    if (disposed || editor.status === 'destroyed') return;
    const active: Record<string, boolean> = {};
    const can: Record<string, boolean> = {};
    for (const { key, name, args, active: holds } of CHROME_COMMANDS) {
      can[key] = safely(() => editor.can(name, args?.(editor)));
      if (holds) active[key] = safely(() => holds(editor));
    }
    revision += 1;
    const held = deltas;
    deltas = [];
    emit({
      revision,
      doc: editor.getJSON(),
      deltas: held,
      selection: editor.getSelection(),
      focused: editor.isFocused(),
      active,
      can,
    });
  };

  const ask = () => {
    if (asked || disposed) return;
    asked = true;
    frame(send);
  };

  const offChange = editor.onChange((delta) => {
    deltas.push(delta);
    ask();
  });
  const offSelection = editor.onSelectionUpdate(ask);
  ask();

  return {
    run: ({ name, args }) => {
      if (disposed) return false;
      let applied: boolean;
      try {
        applied = editor.run(name, args);
      } catch {
        return false;
      }
      // A mark toggled at a caret changes no document and no selection, and still changes what is active.
      ask();
      return applied;
    },
    dispose: () => {
      disposed = true;
      offChange();
      offSelection();
    },
  };
}
