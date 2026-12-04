import { CircleQuestionMarkIcon } from '../icons/lucide/circle-question-mark-icon';
import { IdCardIcon } from '../icons/lucide/id-card-icon';
import { ImageIcon } from '../icons/lucide/image-icon';
import { InfoIcon } from '../icons/lucide/info-icon';
import { LayoutGridIcon } from '../icons/lucide/layout-grid-icon';
import { LayoutPanelTopIcon } from '../icons/lucide/layout-panel-top-icon';
import { MailboxIcon } from '../icons/lucide/mailbox-icon';
import { MousePointerClickIcon } from '../icons/lucide/mouse-pointer-click-icon';
import type { IconProps } from '../ui/icon';

/**
 * The icon of each preset of the web's library, by the id the content reports it by, as the web draws it: the
 * content sends no icon, since the web's are DOM components.
 */
const EDITOR_PRESET_ICONS: Readonly<Record<string, IconProps['as']>> = {
  header: ImageIcon,
  hero: LayoutPanelTopIcon,
  'call-to-action': MousePointerClickIcon,
  'two-up': LayoutGridIcon,
  footer: MailboxIcon,
  'two-columns': LayoutGridIcon,
  faq: CircleQuestionMarkIcon,
  'callout-button': InfoIcon,
  'cards-in-columns': IdCardIcon,
};

/** The icon of the preset `id`: its own, or else the one the web gives a preset declared with none, as a host's. */
function editorPresetIconOf(id: string): IconProps['as'] {
  return Object.hasOwn(EDITOR_PRESET_ICONS, id) ? EDITOR_PRESET_ICONS[id] : LayoutPanelTopIcon;
}

export { EDITOR_PRESET_ICONS, editorPresetIconOf };
