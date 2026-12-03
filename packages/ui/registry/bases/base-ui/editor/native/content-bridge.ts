import type { Delta, DocJSON, EditorSelection, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { CHROME_COMMANDS } from './chrome-commands';
import type { ChromeSource } from './chrome-source';
import type { ChromeCommand } from './protocol';
import { engineOf } from './request-rect';
import { DEFAULT_TOOLBAR_WORDS, type ToolbarWords } from './toolbar-words';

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
  label(words: ToolbarWords): string;
}

/**
 * The host's toolbar, in its order: the marks, text align, colour, link, block type, undo and redo, then the key
 * that opens the slash menu.
 */
const TOOLBAR: readonly ToolbarEntry[] = [
  { id: 'bold', key: 'toggleMark:bold', label: (words) => words.bold },
  { id: 'italic', key: 'toggleMark:italic', label: (words) => words.italic },
  { id: 'underline', key: 'toggleMark:underline', label: (words) => words.underline },
  { id: 'strike', key: 'toggleMark:strike', label: (words) => words.strikethrough },
  { id: 'code', key: 'toggleMark:code', label: (words) => words.inlineCode },
  { id: 'highlight', key: 'toggleMark:highlight', label: (words) => words.highlight },
  { id: 'align', separatorBefore: true, label: (words) => words.layout.textAlign },
  { id: 'color', label: (words) => words.layout.textColor },
  { id: 'link', label: (words) => words.link },
  { id: 'block-type', label: (words) => words.blockType },
  { id: 'undo', key: 'undo', separatorBefore: true, label: (words) => words.undo },
  { id: 'redo', key: 'redo', label: (words) => words.redo },
  { id: 'slash', separatorBefore: true, label: (words) => words.slash },
];

/** The toolbar's items as `can` and `active` read them at the caret; an item that opens a panel can always run. */
function toolbarItemsOf(
  words: ToolbarWords,
  can: Record<string, boolean>,
  active: Record<string, boolean>,
): MenuItemSnapshot[] {
  return TOOLBAR.map(({ id, key, label, separatorBefore }) => ({
    id,
    label: label(words),
    keywords: [],
    ...(separatorBefore ? { separatorBefore } : {}),
    can: key === undefined || can[key] === true,
    ...(key !== undefined && key in active ? { active: active[key] } : {}),
  }));
}

/** The marks a link is stored as: the document's, and an email's, whose href may hold variables. */
const LINK_MARKS = ['link', 'emailLink'] as const;

/**
 * The address of the link the selection is in, or null where it is in none. The engine, which holds the mark's
 * attributes, is found through the page's views, so it is looked for only once the selection is in a link.
 */
function linkAt(editor: IEditor): ContentSnapshot['link'] {
  const mark = LINK_MARKS.find((name) => editor.isActive(name));
  const href: unknown = mark === undefined ? null : engineOf(editor)?.getAttributes(mark).href;
  return { href: typeof href === 'string' ? href : null };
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
  /** The link the selection is in, which the document's link panel opens on: its address, null outside a link. */
  link: { href: string | null };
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
  /** The words the snapshot's items are named in, such as a profile editor's messages; the rest stay English. */
  messages?: Partial<ToolbarWords>;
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
  const words: ToolbarWords = { ...DEFAULT_TOOLBAR_WORDS, ...options.messages };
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
      toolbarItems: toolbarItemsOf(words, can, active),
      link: linkAt(editor),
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
