import { ArrowDownIcon } from '../icons/lucide/arrow-down-icon';
import { ArrowUpIcon } from '../icons/lucide/arrow-up-icon';
import { CopyIcon } from '../icons/lucide/copy-icon';
import { TrashIcon } from '../icons/lucide/trash-icon';
import type { IconProps } from '../ui/icon';

/**
 * The icon of each block menu item the web's features draw with one, by the id the content reports it by: the
 * content sends no icon, since the web's are DOM components. The email's block menu reuses these ids.
 */
const EDITOR_BLOCK_MENU_ICONS: Readonly<Record<string, IconProps['as']>> = {
  duplicate: CopyIcon,
  'move-up': ArrowUpIcon,
  'move-down': ArrowDownIcon,
  delete: TrashIcon,
};

/** The icon of the block menu item `id`, or none for one the web draws with none, as an item of a group. */
function editorBlockMenuIconOf(id: string): IconProps['as'] | undefined {
  return Object.hasOwn(EDITOR_BLOCK_MENU_ICONS, id) ? EDITOR_BLOCK_MENU_ICONS[id] : undefined;
}

export { EDITOR_BLOCK_MENU_ICONS, editorBlockMenuIconOf };
