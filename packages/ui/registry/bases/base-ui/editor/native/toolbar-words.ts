import { DEFAULT_LAYOUT_WORDS, type LayoutWords } from '../document/layout/layout-words';

/** The kinds of text the block type panel turns a block into, besides the paragraph styles the layout names. */
export interface BlockTypeWords {
  /** The plain paragraph. */
  paragraph: string;
  heading1: string;
  heading2: string;
  heading3: string;
  bulletList: string;
  orderedList: string;
  taskList: string;
  blockquote: string;
}

/**
 * Every word a host's formatting toolbar and the native panels it opens show: the toolbar's name, each item's, and
 * the panels' own. A profile editor's `ProfileEditorMessages` holds them under the same keys.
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
  /**
   * Names the control that opens a block's settings, such as an email block's numbers, and the native toolbar's key
   * that opens the layout panel of the block at the caret.
   */
  blockSettings: string;
  /** The native toolbar's key that takes back the last edit. */
  undo: string;
  /** The native toolbar's key that puts back the edit undo took. */
  redo: string;
  /** The native toolbar's key that opens the slash menu at the caret. */
  slash: string;
  /** The native toolbar's key that opens the presets panel, and the panel's name. */
  presets: string;
  /** The names of the alignment and colour controls. */
  layout: Pick<LayoutWords, 'textAlign' | 'textColor'>;
  /** The native block type panel's choices. */
  blockTypes: BlockTypeWords;
  /** The native colour panel's swatch that takes the colour away. */
  noColor: string;
  /** The hint the native link panel's address field shows in the Document Editor, where a link holds no variable. */
  documentLinkPlaceholder: string;
  /** What the native link panel says of an address the Document Editor does not open, such as `javascript:`. */
  documentLinkInvalid: string;
  /** The native layout panel's name for the keys that add a lane to a columns block or remove its last one. */
  columnCount: string;
  /** The native layout panel's choice of how a columns block's width is shared out between its lanes. */
  columnWidths: string;
  /** The native layout panel's key that draws a table's columns at the widths its cells ask for again. */
  resetColumnWidths: string;
  /** The native layout panel's key that inserts a section after the block. */
  insertSection: string;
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
  blockSettings: 'Block settings',
  undo: 'Undo',
  redo: 'Redo',
  slash: 'Insert',
  presets: 'Presets',
  layout: { textAlign: DEFAULT_LAYOUT_WORDS.textAlign, textColor: DEFAULT_LAYOUT_WORDS.textColor },
  blockTypes: {
    paragraph: 'Text',
    heading1: 'Heading 1',
    heading2: 'Heading 2',
    heading3: 'Heading 3',
    bulletList: 'Bulleted list',
    orderedList: 'Numbered list',
    taskList: 'To-do list',
    blockquote: 'Quote',
  },
  noColor: 'None',
  documentLinkPlaceholder: 'https://example.com',
  documentLinkInvalid: 'The link must be a web, mail or phone address, or a path in the site',
  columnCount: 'Columns',
  columnWidths: 'Column widths',
  resetColumnWidths: 'Reset column widths',
  insertSection: 'Insert section',
};
