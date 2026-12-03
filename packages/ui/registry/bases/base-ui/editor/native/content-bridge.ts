import type { Delta, DocJSON, EditorSelection, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { profileMessages, type ProfileEditorMessages } from '../profiles/messages';
import { CHROME_COMMANDS } from './chrome-commands';
import type { ChromeSource } from './chrome-source';
import type { ChromeCommand } from './protocol';

/** One item of a menu or a toolbar the host draws, in the content's words; the host maps its `id` to an icon. */
export interface MenuItemSnapshot {
  id: string;
  label: string;
  group?: string;
  keywords: readonly string[];
  description?: string;
  separatorBefore?: boolean;
  destructive?: boolean;
  checkbox?: boolean;
  /** Why the item cannot run now; absent when it can. */
  disabledReason?: string;
  /** Whether the item's result already holds at the caret, which the host shows as pressed or checked. */
  active?: boolean;
  /** Whether the item can run at the caret. */
  can: boolean;
}

/** One of the host's toolbar items: the `CHROME_COMMANDS` key it runs, or none for an item that opens a panel. */
interface ToolbarEntry {
  id: string;
  key?: string;
  /** Opens a group of the toolbar after a rule. */
  separatorBefore?: true;
  label(messages: ProfileEditorMessages): string;
}

/**
 * The host's toolbar, in its order: the marks, text align, colour, link, block type, undo and redo, then the key
 * that opens the slash menu. The marks no profile stores have no `ProfileEditorMessages` key, so they keep the
 * document toolbar's English.
 */
const TOOLBAR: readonly ToolbarEntry[] = [
  { id: 'bold', key: 'toggleMark:bold', label: (messages) => messages.bold },
  { id: 'italic', key: 'toggleMark:italic', label: (messages) => messages.italic },
  { id: 'underline', key: 'toggleMark:underline', label: () => 'Underline' },
  { id: 'strike', key: 'toggleMark:strike', label: () => 'Strikethrough' },
  { id: 'code', key: 'toggleMark:code', label: () => 'Inline code' },
  { id: 'highlight', key: 'toggleMark:highlight', label: () => 'Highlight' },
  { id: 'align', separatorBefore: true, label: (messages) => messages.layout.textAlign },
  { id: 'color', label: (messages) => messages.layout.textColor },
  { id: 'link', label: (messages) => messages.link },
  { id: 'block-type', label: (messages) => messages.blockType },
  { id: 'undo', key: 'undo', separatorBefore: true, label: (messages) => messages.undo },
  { id: 'redo', key: 'redo', label: (messages) => messages.redo },
  { id: 'slash', separatorBefore: true, label: (messages) => messages.slash },
];

/** The toolbar's items as `can` and `active` read them at the caret; an item that opens a panel can always run. */
function toolbarItemsOf(
  messages: ProfileEditorMessages,
  can: Record<string, boolean>,
  active: Record<string, boolean>,
): MenuItemSnapshot[] {
  return TOOLBAR.map(({ id, key, label, separatorBefore }) => ({
    id,
    label: label(messages),
    keywords: [],
    ...(separatorBefore ? { separatorBefore } : {}),
    can: key === undefined || can[key] === true,
    ...(key !== undefined && key in active ? { active: active[key] } : {}),
  }));
}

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
  /** The host's toolbar, in its order and the content's words. */
  toolbarItems: readonly MenuItemSnapshot[];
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
  /** The words the snapshot's items are named in; the rest stay `DEFAULT_PROFILE_MESSAGES`'s English. */
  messages?: Partial<ProfileEditorMessages>;
  /** Calls `callback` before the next frame is drawn. Default: `requestAnimationFrame`. */
  frame?(callback: () => void): void;
}

/**
 * Sends `editor`'s state to a host as it changes, one snapshot per frame however many transactions the frame
 * holds, and one as it starts, and runs the host's commands in it. The host owns an email's or an SMS's value
 * on the web too, so the bridge loads no value: the content applies one that is not an echo of its own.
 */
export function createContentBridge(editor: IEditor, options: ContentBridgeOptions): ContentBridge {
  const { emit, frame = (callback: () => void) => requestAnimationFrame(callback) } = options;
  const messages = profileMessages(options.messages);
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
      can[key] = editor.can(name, args?.(editor));
      if (holds) active[key] = holds(editor);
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
      toolbarItems: toolbarItemsOf(messages, can, active),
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
