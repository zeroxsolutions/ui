import { MousePointerClickIcon } from '@/registry/bases/base-ui/icons/lucide/mouse-pointer-click-icon';
import type { SlashItem } from '@zeroxsolutions/editor-core/document/core/index';
import { DEFAULT_PROFILE_MESSAGES } from '../../messages';

const emailButtonSlashItem: SlashItem = {
  id: 'email-button',
  title: DEFAULT_PROFILE_MESSAGES.blocks.button.title,
  description: DEFAULT_PROFILE_MESSAGES.blocks.button.description,
  icon: MousePointerClickIcon,
  group: DEFAULT_PROFILE_MESSAGES.blockGroup,
  keywords: ['button', 'cta', 'link'],
  command: 'insertEmailBlock',
  args: { kind: 'button' },
};

export { emailButtonSlashItem };
