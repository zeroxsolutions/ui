import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  ALIGNS,
  COLOR_TOKENS,
  PARAGRAPH_SIZES,
  SECTION_BACKGROUNDS,
  SECTION_WIDTHS,
  SPACES,
  TEXT_ALIGNS,
  VALIGNS,
  type SectionLayout,
} from '@zeroxsolutions/editor-core/template/layout/index';
import { SECTION_DEFAULTS } from '../document/features/section/section-defaults';
import { COLUMN_RATIOS } from './protocol';
import { laidOutBlockOf } from './snapshot/layout';
import type { SnapshotContext } from './snapshot/snapshot-context';

/**
 * A command a host's chrome offers, under the key its snapshot reports it by: the content bridge reads
 * `editor.can(name, args?.(editor))` into `can[key]` and, for a command with `active`, `active(editor)` into
 * `active[key]`.
 */
export interface ChromeCommandSpec {
  /** The name the snapshot reports the command by, such as `toggleMark:bold`: unique across `CHROME_COMMANDS`. */
  key: string;
  /** The command's editor-core name. */
  name: string;
  /** The arguments `can` is asked with, read at the caret as each snapshot is taken. */
  args?(editor: IEditor): unknown;
  /** Whether the command's result already holds at the caret, which a host shows as pressed or checked. */
  active?(editor: IEditor): boolean;
  /**
   * Whether the snapshot asks `can` at all; one it does not ask is reported as unable to run, and its `active` is
   * not read. Every command is asked when absent.
   */
  offered?(context: SnapshotContext): boolean;
}

/** The marks a toolbar toggles. An editor whose schema lacks one reports it as neither runnable nor active. */
const MARKS = ['bold', 'italic', 'underline', 'strike', 'code', 'highlight', 'subscript', 'superscript'] as const;

/** The heading levels the block type menus offer. */
const HEADING_LEVELS = [1, 2, 3] as const;

/** Whether the lines at the caret are aligned to `align`, as the bubble menu reads them. */
const alignedTo = (editor: IEditor, align: string): boolean =>
  editor.isActive('paragraph', { textAlign: align }) || editor.isActive('heading', { textAlign: align });

/** The marks a colour swatch sets, by the name the snapshot reports their tokens under. */
const PAINTS = [
  { mark: 'textColor', command: 'setTextColor' },
  { mark: 'textBackground', command: 'setTextBackground' },
] as const;

/** Whether the selection carries `mark` at `token`; `default` is a colour's absence, so it holds where none does. */
const paintedWith = (editor: IEditor, mark: string, token: string): boolean =>
  token === 'default'
    ? !COLOR_TOKENS.some((other) => other !== 'default' && editor.isActive(mark, { token: other }))
    : editor.isActive(mark, { token });

/** Whether a host's layout panel is open on a block, which the layout commands below are asked about only then. */
const laysOut = ({ editor, layoutPanel }: SnapshotContext): boolean => layoutPanel && laidOutBlockOf(editor) !== null;

/** Where the block the layout panel is open on starts, which every layout command names as its `pos`. */
const laidOutPos = (editor: IEditor): number | undefined => laidOutBlockOf(editor)?.pos;

/**
 * What a section draws as while it sets no value. Its own module imports nothing; here, beside the tokens, a token
 * renamed in editor-core fails the type check.
 */
const SECTION_DRAWN = SECTION_DEFAULTS satisfies Required<SectionLayout>;

/** The block layout keys a layout panel steps through, each a key of `setBlockLayout`'s `layout` taking a space. */
const SPACE_KEYS = ['spaceBefore', 'spaceAfter'] as const;

/** The lane counts a layout panel adds or removes a lane to reach: two up to the most any columns block holds. */
const LANE_COUNTS = [2, 3, 4] as const;

/** A section's value as `setSectionLayout` stores it: none for the value a section draws while it sets none. */
const sectionValue = <Key extends keyof typeof SECTION_DRAWN>(key: Key, value: string): string | null =>
  value === SECTION_DRAWN[key] ? null : value;

/**
 * The commands of a host's layout panel, on the block the panel is open on: its place across its line, its bleed
 * and its spaces; a columns block's lanes, their weights and where their blocks sit; a table's column widths; a
 * section's background, padding and width; and a section inserted after the block.
 */
const LAYOUT_COMMANDS: readonly ChromeCommandSpec[] = [
  ...ALIGNS.map((align) => ({
    key: `setBlockLayout:align:${align}`,
    name: 'setBlockLayout',
    args: (editor: IEditor) => ({ pos: laidOutPos(editor), layout: { align } }),
    offered: laysOut,
  })),
  {
    key: 'setBlockLayout:width:full',
    name: 'setBlockLayout',
    args: (editor) => ({ pos: laidOutPos(editor), layout: { width: 'full' } }),
    offered: laysOut,
  },
  {
    key: 'setBlockLayout:width:none',
    name: 'setBlockLayout',
    args: (editor) => ({ pos: laidOutPos(editor), layout: { width: null } }),
    offered: laysOut,
  },
  ...SPACE_KEYS.flatMap((space) =>
    SPACES.map((value) => ({
      key: `setBlockLayout:${space}:${value}`,
      name: 'setBlockLayout',
      args: (editor: IEditor) => ({ pos: laidOutPos(editor), layout: { [space]: value } }),
      offered: laysOut,
    })),
  ),
  // A lane added or removed weighs the lanes even again, as the web's columns toolbar does.
  ...LANE_COUNTS.map((lanes) => ({
    key: `setColumnsLayout:lanes:${lanes}`,
    name: 'setColumnsLayout',
    args: (editor: IEditor) => ({ pos: laidOutPos(editor), lanes, ratio: Array.from({ length: lanes }, () => 1) }),
    offered: laysOut,
  })),
  ...COLUMN_RATIOS.map((ratio) => ({
    key: `setColumnsLayout:ratio:${ratio.join(',')}`,
    name: 'setColumnsLayout',
    args: (editor: IEditor) => ({ pos: laidOutPos(editor), ratio }),
    offered: laysOut,
  })),
  ...VALIGNS.map((valign) => ({
    key: `setColumnsLayout:valign:${valign}`,
    name: 'setColumnsLayout',
    args: (editor: IEditor) => ({ pos: laidOutPos(editor), valign }),
    offered: laysOut,
  })),
  {
    key: 'setTableLayout:reset',
    name: 'setTableLayout',
    args: (editor) => ({ pos: laidOutPos(editor), columnWidths: null }),
    offered: laysOut,
  },
  ...SECTION_BACKGROUNDS.map((background) => ({
    key: `setSectionLayout:background:${background}`,
    name: 'setSectionLayout',
    args: (editor: IEditor) => ({
      pos: laidOutPos(editor),
      layout: { background: sectionValue('background', background) },
    }),
    offered: laysOut,
  })),
  ...SPACES.map((padding) => ({
    key: `setSectionLayout:padding:${padding}`,
    name: 'setSectionLayout',
    args: (editor: IEditor) => ({ pos: laidOutPos(editor), layout: { padding: sectionValue('padding', padding) } }),
    offered: laysOut,
  })),
  ...SECTION_WIDTHS.map((width) => ({
    key: `setSectionLayout:width:${width}`,
    name: 'setSectionLayout',
    args: (editor: IEditor) => ({ pos: laidOutPos(editor), layout: { width: sectionValue('width', width) } }),
    offered: laysOut,
  })),
  { key: 'insertSection', name: 'insertSection', offered: laysOut },
];

/** Every command a host's chrome runs by key, in the order a toolbar lists them. */
export const CHROME_COMMANDS: readonly ChromeCommandSpec[] = [
  ...MARKS.map((mark) => ({
    key: `toggleMark:${mark}`,
    name: 'toggleMark',
    args: () => ({ name: mark }),
    active: (editor: IEditor) => editor.isActive(mark),
  })),
  ...TEXT_ALIGNS.map((align) => ({
    key: `setTextAlign:${align}`,
    name: 'setTextAlign',
    args: () => ({ align }),
    active: (editor: IEditor) => alignedTo(editor, align),
  })),
  ...PARAGRAPH_SIZES.map((size) => ({
    key: `setParagraphSize:${size}`,
    name: 'setParagraphSize',
    args: () => ({ size }),
    active: (editor: IEditor) => editor.isActive('paragraph', { size }),
  })),
  // Keyed by the mark, as `textColor:red`: the swatch `default` runs its command with a null token.
  ...PAINTS.flatMap(({ mark, command }) =>
    COLOR_TOKENS.map((token) => ({
      key: `${mark}:${token}`,
      name: command,
      args: () => ({ token: token === 'default' ? null : token }),
      active: (editor: IEditor) => paintedWith(editor, mark, token),
    })),
  ),
  { key: 'setParagraph', name: 'setParagraph', active: (editor) => editor.isActive('paragraph') },
  ...HEADING_LEVELS.map((level) => ({
    key: `toggleHeading:${level}`,
    name: 'toggleHeading',
    args: () => ({ level }),
    active: (editor: IEditor) => editor.isActive('heading', { level }),
  })),
  { key: 'toggleBulletList', name: 'toggleBulletList', active: (editor) => editor.isActive('bulletList') },
  { key: 'toggleOrderedList', name: 'toggleOrderedList', active: (editor) => editor.isActive('orderedList') },
  { key: 'toggleTaskList', name: 'toggleTaskList', active: (editor) => editor.isActive('taskList') },
  { key: 'toggleBlockquote', name: 'toggleBlockquote', active: (editor) => editor.isActive('blockquote') },
  { key: 'undo', name: 'undo' },
  { key: 'redo', name: 'redo' },
  ...LAYOUT_COMMANDS,
];
