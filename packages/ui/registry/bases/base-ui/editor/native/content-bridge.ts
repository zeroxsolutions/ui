import type { Delta, DocJSON, EditorSelection, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { EditorEmailBlock, ProfileProblem, VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import type {
  LayoutAlign,
  LayoutSpace,
  LayoutWidth,
  SectionBackground,
  SectionWidth,
  VAlign,
} from '@zeroxsolutions/editor-core/template/layout/index';
import { runBridgeCommand } from './bridge-commands';
import { CHROME_COMMANDS } from './chrome-commands';
import type { ChromeSource } from './chrome-source';
import type { ChromeCommand, ContentRect } from './protocol';
import { addressOf, onHostAddressChange, type AddressAtPanel } from './host-addresses';
import { engineOf } from './request-rect';
import { blockMenuOf, onBlockMenuRequestChange } from './snapshot/block-menu';
import { emailBlocksOf } from './snapshot/email-blocks';
import { layoutOf } from './snapshot/layout';
import { presetCountOf, presetsOf } from './snapshot/presets';
import { onProblemsChange, problemsOf } from './snapshot/problems';
import { slashItemsOf } from './snapshot/slash-items';
import { smsBodyOf } from './snapshot/sms-body';
import type { SnapshotContext } from './snapshot/snapshot-context';
import { variablesOf } from './snapshot/variables';
import { DEFAULT_TOOLBAR_WORDS, type ToolbarWords } from './toolbar-words';
import { onSlashQueryChange, slashQueryOf } from './use-slash-requests';
import { onVariableQueryChange } from './use-variable-requests';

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

/** The kind of controls a host's layout panel draws for a block, as the web's toolbar of that block does. */
export type BlockLayoutKind = 'image' | 'columns' | 'table' | 'section' | 'code';

/**
 * The layout of the innermost block the selection is in, or picks whole, that a host's layout panel lays out, read
 * from the block's own attributes.
 */
export interface BlockLayoutAtCaret {
  /** The block's position in the document. */
  pos: number;
  type: string;
  kind: BlockLayoutKind;
  /** Where the block is drawn in the content, which the layout panel hangs from on a tablet. */
  rect: ContentRect;
  align?: LayoutAlign;
  width?: LayoutWidth;
  spaceBefore?: LayoutSpace;
  spaceAfter?: LayoutSpace;
  columns?: {
    /** The weights of the lanes, as the block stores them. */
    ratio: number[];
    /** The most lanes the toolbar adds up to. */
    lanes?: number;
    valign?: VAlign;
  };
  table?: {
    /** The share of the table each column takes; null for columns the table sizes itself. */
    columnWidths: number[] | null;
  };
  section?: {
    background?: SectionBackground;
    padding?: LayoutSpace;
    width?: SectionWidth;
  };
}

/** One preset of the presets panel, in the content's words; whether it can be inserted at the caret is `can`. */
export interface PresetSnapshot {
  id: string;
  label: string;
  description: string;
  keywords: readonly string[];
  can: boolean;
}

/** One of the host's toolbar items: the `CHROME_COMMANDS` key it runs, or none for an item that opens a panel. */
interface ToolbarEntry {
  id: string;
  key?: string;
  /** Opens a group of the toolbar after a rule. */
  separatorBefore?: true;
  label(words: ToolbarWords): string;
  /** Whether the toolbar holds the item, by what the same snapshot names; always when absent. */
  shown?(at: ToolbarContext): boolean;
}

/** What the toolbar's items are shown by. */
interface ToolbarContext {
  /** The block the selection is in that the layout panel lays out, or null. */
  layout: BlockLayoutAtCaret | null;
  /** Whether the editor's features hold a preset. */
  presets: boolean;
  /** Whether the editor's schema holds a link mark, a document's or an email's. */
  links: boolean;
}

/**
 * The host's toolbar, in its order: the marks, text align, colour, link, block type, the settings of the block the
 * selection is in, undo and redo, then the keys that open the slash menu and the presets.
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
  { id: 'link', label: (words) => words.link, shown: ({ links }) => links },
  { id: 'block-type', label: (words) => words.blockType },
  // While the selection is in a block the layout panel lays out, which the key opens.
  { id: 'layout', label: (words) => words.blockSettings, shown: ({ layout }) => layout !== null },
  { id: 'undo', key: 'undo', separatorBefore: true, label: (words) => words.undo },
  { id: 'redo', key: 'redo', label: (words) => words.redo },
  { id: 'slash', separatorBefore: true, label: (words) => words.slash },
  { id: 'presets', label: (words) => words.presets, shown: ({ presets }) => presets },
];

/**
 * The toolbar's items as `can` and `active` read them at the caret, with Block settings while `at` names a block and
 * Presets while the editor holds a preset; an item that opens a panel can always run.
 */
function toolbarItemsOf(
  at: ToolbarContext,
  words: ToolbarWords,
  can: Record<string, boolean>,
  active: Record<string, boolean>,
): MenuItemSnapshot[] {
  return TOOLBAR.filter(({ shown }) => shown?.(at) ?? true).map(({ id, key, label, separatorBefore }) => ({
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

/** Whether the editor's schema holds a link mark, which the toolbar's Link key is drawn for. */
function holdsLinks(editor: IEditor): boolean {
  const marks = engineOf(editor)?.schema.marks;
  return marks !== undefined && LINK_MARKS.some((name) => name in marks);
}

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
  /** The items the slash menu offers, in the content's order. */
  slashItems: readonly MenuItemSnapshot[];
  /** The items the block menu offers: those that are visible, with a group's items expanded. */
  blockMenu: readonly MenuItemSnapshot[];
  /** The layout of the block the selection is in that a host's layout panel lays out; null where it is in none. */
  layout: BlockLayoutAtCaret | null;
  /** The presets the presets panel offers, filtered by the query the host last set. */
  presets: readonly PresetSnapshot[];
  /** How many presets the editor's features hold, which the web's panel offers a search over beyond six. */
  presetCount: number;
  /** An SMS's body as the editor last reported it through `onChange`, or loaded it; null in an editor that has none. */
  body: string | null;
  /**
   * The variables the profile declares that the open variable menu lists: those whose label or name holds the query
   * typed after the variable's opening, or all of them in the host's menu opened with none typed. None while no
   * variable menu is open, and none in the Document Editor.
   */
  variables: readonly VariableDeclaration[];
  /** An email's blocks as the editor reports them; null in an editor that has none. */
  blocks: EditorEmailBlock[] | null;
  /** The profile's problems as last read; none in the Document Editor. */
  problems: readonly ProfileProblem[];
  /** The address field the host's address panel is open on, checked as the web's popover checks it; null with none. */
  address: AddressAtPanel | null;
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
  const context: SnapshotContext = {
    editor,
    source: options.source,
    slashQuery: null,
    hostSlashQuery: null,
    presetQuery: null,
    layoutPanel: false,
    variablePanel: false,
  };

  const send = () => {
    asked = false;
    if (disposed || editor.status === 'destroyed') return;
    context.slashQuery = slashQueryOf(editor) ?? context.hostSlashQuery;
    const active: Record<string, boolean> = {};
    const can: Record<string, boolean> = {};
    for (const { key, name, args, active: holds, offered } of CHROME_COMMANDS) {
      if (offered?.(context) === false) {
        can[key] = false;
        if (holds) active[key] = false;
        continue;
      }
      can[key] = editor.can(name, args?.(editor));
      if (holds) active[key] = holds(editor);
    }
    const layout = layoutOf(context);
    const links = holdsLinks(editor);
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
      toolbarItems: toolbarItemsOf({ layout, presets: presetCountOf(context) > 0, links }, words, can, active),
      link: linkAt(editor),
      slashItems: slashItemsOf(context),
      blockMenu: blockMenuOf(context),
      layout,
      presets: presetsOf(context),
      presetCount: presetCountOf(context),
      body: smsBodyOf(context),
      variables: variablesOf(context),
      blocks: emailBlocksOf(context),
      problems: problemsOf(context),
      address: addressOf(context),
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
  // Escape and a host's dismissal close the slash menu with no transaction, and change what it offers.
  const offSlashQuery = onSlashQueryChange(editor, ask);
  // So does the variable menu, and the variables it lists.
  const offVariableQuery = onVariableQueryChange(editor, ask);
  // The block menu's items enter the snapshot as the content asks for the menu, and leave it as the host closes it.
  const offBlockMenu = onBlockMenuRequestChange(editor, ask);
  // An email reads its problems a while after an edit, and asks for an address panel, with no transaction.
  const offProblems = onProblemsChange(editor, ask);
  const offAddress = onHostAddressChange(editor, ask);
  ask();

  return {
    run: ({ name, args }) => {
      if (disposed) return false;
      let applied: boolean;
      try {
        applied = runBridgeCommand(context, name, args) ?? editor.run(name, args);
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
      offSlashQuery();
      offVariableQuery();
      offBlockMenu();
      offProblems();
      offAddress();
    },
  };
}
