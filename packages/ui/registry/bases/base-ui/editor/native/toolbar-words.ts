import { DEFAULT_LAYOUT_WORDS, type LayoutWords } from '../document/layout/layout-words';

/**
 * Every word a host's formatting toolbar shows: its name and each item's. A profile editor's
 * `ProfileEditorMessages` holds them under the same keys.
 */
export interface ToolbarWords {
  /** The toolbar's name, which tells it from another toolbar on the page. */
  formatting: string;
  bold: string;
  italic: string;
  /** The underline mark, which no email or SMS stores. */
  underline: string;
  /** The strikethrough mark, which no email or SMS stores. */
  strikethrough: string;
  /** The inline code mark, which no email or SMS stores. */
  inlineCode: string;
  /** The highlight mark, which no email or SMS stores. */
  highlight: string;
  /** The link control in the toolbar, the bubble and a button's block menu, and the heading of its popover. */
  link: string;
  /** The native toolbar's key that opens the kinds of text the block at the caret can become. */
  blockType: string;
  /** The native toolbar's key that takes back the last edit. */
  undo: string;
  /** The native toolbar's key that puts back the edit undo took. */
  redo: string;
  /** The native toolbar's key that opens the slash menu at the caret. */
  slash: string;
  /** The names of the alignment and colour controls. */
  layout: Pick<LayoutWords, 'textAlign' | 'textColor'>;
}

/** The toolbar's English, which a host's words are merged over. */
export const DEFAULT_TOOLBAR_WORDS: ToolbarWords = {
  formatting: 'Formatting',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strikethrough: 'Strikethrough',
  inlineCode: 'Inline code',
  highlight: 'Highlight',
  link: 'Link',
  blockType: 'Block type',
  undo: 'Undo',
  redo: 'Redo',
  slash: 'Insert',
  layout: { textAlign: DEFAULT_LAYOUT_WORDS.textAlign, textColor: DEFAULT_LAYOUT_WORDS.textColor },
};
