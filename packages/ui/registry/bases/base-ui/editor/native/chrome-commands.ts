import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { COLOR_TOKENS, PARAGRAPH_SIZES, TEXT_ALIGNS } from '@zeroxsolutions/editor-core/template/layout/index';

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
];
