import type { JSONValue } from '@/components/editor/web/editor/native/protocol';
import { CodeIcon } from '../icons/lucide/code-icon';
import { Heading1Icon } from '../icons/lucide/heading-1-icon';
import { HighlighterIcon } from '../icons/lucide/highlighter-icon';
import { ItalicIcon } from '../icons/lucide/italic-icon';
import { LayoutPanelTopIcon } from '../icons/lucide/layout-panel-top-icon';
import { LetterBIcon } from '../icons/lucide/letter-b-icon';
import { LinkIcon } from '../icons/lucide/link-icon';
import { PaletteIcon } from '../icons/lucide/palette-icon';
import { PlusIcon } from '../icons/lucide/plus-icon';
import { RedoIcon } from '../icons/lucide/redo-icon';
import { Settings2Icon } from '../icons/lucide/settings-2-icon';
import { StrikethroughIcon } from '../icons/lucide/strikethrough-icon';
import { TextAlignStartIcon } from '../icons/lucide/text-align-start-icon';
import { UnderlineIcon } from '../icons/lucide/underline-icon';
import { UndoIcon } from '../icons/lucide/undo-icon';
import type { EditorPanelName } from './editor-bridge';
import type { IconProps } from '../ui/icon';

/** What a toolbar item the content reports does when pressed: run a command, or open a panel. */
type EditorToolbarControl = { icon: IconProps['as'] } & (
  | { command: string; args?: JSONValue }
  | { panel: EditorPanelName }
);

/** The toolbar's controls, by the id the content reports each item by; an item with no row here is not drawn. */
const EDITOR_TOOLBAR_CONTROLS: Readonly<Record<string, EditorToolbarControl>> = {
  bold: { icon: LetterBIcon, command: 'toggleMark', args: { name: 'bold' } },
  italic: { icon: ItalicIcon, command: 'toggleMark', args: { name: 'italic' } },
  underline: { icon: UnderlineIcon, command: 'toggleMark', args: { name: 'underline' } },
  strike: { icon: StrikethroughIcon, command: 'toggleMark', args: { name: 'strike' } },
  code: { icon: CodeIcon, command: 'toggleMark', args: { name: 'code' } },
  highlight: { icon: HighlighterIcon, command: 'toggleMark', args: { name: 'highlight' } },
  align: { icon: TextAlignStartIcon, panel: 'align' },
  color: { icon: PaletteIcon, panel: 'color' },
  link: { icon: LinkIcon, panel: 'link' },
  'block-type': { icon: Heading1Icon, panel: 'block-type' },
  layout: { icon: Settings2Icon, panel: 'layout' },
  undo: { icon: UndoIcon, command: 'undo' },
  redo: { icon: RedoIcon, command: 'redo' },
  slash: { icon: PlusIcon, panel: 'slash' },
  presets: { icon: LayoutPanelTopIcon, panel: 'presets' },
};

export { EDITOR_TOOLBAR_CONTROLS };
export type { EditorToolbarControl };
