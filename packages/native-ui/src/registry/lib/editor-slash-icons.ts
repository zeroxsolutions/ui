import { AtSignIcon } from '../icons/lucide/at-sign-icon';
import { AudioLinesIcon } from '../icons/lucide/audio-lines-icon';
import { BlocksIcon } from '../icons/lucide/blocks-icon';
import { BookmarkIcon } from '../icons/lucide/bookmark-icon';
import { BracesIcon } from '../icons/lucide/braces-icon';
import { ChevronRightIcon } from '../icons/lucide/chevron-right-icon';
import { ChevronsUpDownIcon } from '../icons/lucide/chevrons-up-down-icon';
import { ClapperboardIcon } from '../icons/lucide/clapperboard-icon';
import { CodeIcon } from '../icons/lucide/code-icon';
import { FileTextIcon } from '../icons/lucide/file-text-icon';
import { FrameIcon } from '../icons/lucide/frame-icon';
import { Heading1Icon } from '../icons/lucide/heading-1-icon';
import { Heading2Icon } from '../icons/lucide/heading-2-icon';
import { Heading3Icon } from '../icons/lucide/heading-3-icon';
import { IdCardIcon } from '../icons/lucide/id-card-icon';
import { ImageIcon } from '../icons/lucide/image-icon';
import { InfoIcon } from '../icons/lucide/info-icon';
import { LayoutGridIcon } from '../icons/lucide/layout-grid-icon';
import { LayoutPanelTopIcon } from '../icons/lucide/layout-panel-top-icon';
import { ListIcon } from '../icons/lucide/list-icon';
import { ListOrderedIcon } from '../icons/lucide/list-ordered-icon';
import { ListTodoIcon } from '../icons/lucide/list-todo-icon';
import { MailboxIcon } from '../icons/lucide/mailbox-icon';
import { MinusIcon } from '../icons/lucide/minus-icon';
import { MousePointerClickIcon } from '../icons/lucide/mouse-pointer-click-icon';
import { RadicalIcon } from '../icons/lucide/radical-icon';
import { SigmaIcon } from '../icons/lucide/sigma-icon';
import { TableIcon } from '../icons/lucide/table-icon';
import { TextAlignStartIcon } from '../icons/lucide/text-align-start-icon';
import { TextQuoteIcon } from '../icons/lucide/text-quote-icon';
import { WorkflowIcon } from '../icons/lucide/workflow-icon';
import type { IconProps } from '../ui/icon';

/**
 * The icon of each slash item the web's features and the email kit offer, by the id the content reports it by, as
 * the web draws it: the content sends no icon, since the web's are DOM components.
 */
const EDITOR_SLASH_ICONS: Readonly<Record<string, IconProps['as']>> = {
  h1: Heading1Icon,
  h2: Heading2Icon,
  h3: Heading3Icon,
  bulletList: ListIcon,
  orderedList: ListOrderedIcon,
  taskList: ListTodoIcon,
  blockquote: TextQuoteIcon,
  divider: MinusIcon,
  callout: InfoIcon,
  toggle: ChevronRightIcon,
  table: TableIcon,
  codeBlock: CodeIcon,
  mermaid: WorkflowIcon,
  'math-block': SigmaIcon,
  'math-inline': RadicalIcon,
  embed: FrameIcon,
  'toggle-heading-1': Heading1Icon,
  'toggle-heading-2': Heading2Icon,
  'toggle-heading-3': Heading3Icon,
  button: MousePointerClickIcon,
  columns: LayoutGridIcon,
  'block-card': IdCardIcon,
  'block-bookmark': BookmarkIcon,
  'block-file': FileTextIcon,
  'block-media': ClapperboardIcon,
  'block-media-audio': AudioLinesIcon,
  'block-tableOfContents': ListIcon,
  image: ImageIcon,
  section: LayoutPanelTopIcon,
  'email-paragraph': TextAlignStartIcon,
  'email-button': MousePointerClickIcon,
  'email-columns': LayoutGridIcon,
  'email-section': LayoutPanelTopIcon,
  'email-html': LayoutPanelTopIcon,
  'email-heading': Heading2Icon,
  'email-quote': TextQuoteIcon,
  'email-image': ImageIcon,
  'email-table': TableIcon,
  'email-block-hero': LayoutPanelTopIcon,
  'email-block-card': IdCardIcon,
  'email-block-socialLinks': AtSignIcon,
  'email-block-spacer': ChevronsUpDownIcon,
  'email-block-legalFooter': MailboxIcon,
};

/** The prefix of the id of an SMS's slash item, which inserts a variable. */
const SMS_VARIABLE_ITEM = 'sms-variable-';

/**
 * The icon of the slash item `id`: its own, a variable's, or else the blocks icon the web gives a product's block,
 * as a preset or an email block a host declares.
 */
function editorSlashIconOf(id: string): IconProps['as'] {
  if (Object.hasOwn(EDITOR_SLASH_ICONS, id)) return EDITOR_SLASH_ICONS[id];
  return id.startsWith(SMS_VARIABLE_ITEM) ? BracesIcon : BlocksIcon;
}

export { EDITOR_SLASH_ICONS, editorSlashIconOf };
