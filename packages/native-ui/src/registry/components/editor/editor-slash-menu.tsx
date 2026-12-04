import type { ReactNode } from 'react';
import type { BridgeCommandArgs } from '@/components/editor/web/editor/native/protocol';
import { BlocksIcon } from '../../icons/lucide/blocks-icon';
import { BracesIcon } from '../../icons/lucide/braces-icon';
import { CodeIcon } from '../../icons/lucide/code-icon';
import { Heading1Icon } from '../../icons/lucide/heading-1-icon';
import { Heading2Icon } from '../../icons/lucide/heading-2-icon';
import { Heading3Icon } from '../../icons/lucide/heading-3-icon';
import { ImageIcon } from '../../icons/lucide/image-icon';
import { ListIcon } from '../../icons/lucide/list-icon';
import { ListOrderedIcon } from '../../icons/lucide/list-ordered-icon';
import { ListTodoIcon } from '../../icons/lucide/list-todo-icon';
import { MinusIcon } from '../../icons/lucide/minus-icon';
import { SigmaIcon } from '../../icons/lucide/sigma-icon';
import { TableIcon } from '../../icons/lucide/table-icon';
import { TextQuoteIcon } from '../../icons/lucide/text-quote-icon';
import { editorWordsOf } from '../../lib/editor-words';
import { Icon, type IconProps } from '../../ui/icon';
import type { EditorPanelsContentProps } from './editor-panels';
import { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList } from './editor-menu';

/** The icon of each slash item the editors offer, by the id the content reports it by. */
const EDITOR_SLASH_MENU_ICONS: Readonly<Record<string, IconProps['as']>> = {
  h1: Heading1Icon,
  h2: Heading2Icon,
  h3: Heading3Icon,
  bulletList: ListIcon,
  orderedList: ListOrderedIcon,
  taskList: ListTodoIcon,
  blockquote: TextQuoteIcon,
  divider: MinusIcon,
  codeBlock: CodeIcon,
  image: ImageIcon,
  table: TableIcon,
  'math-block': SigmaIcon,
};

/** The prefix of the id of an SMS's slash item, which inserts a variable. */
const SMS_VARIABLE_ITEM = 'sms-variable-';

/** The icon of the slash item `id`: its own, a variable's, or else the blocks icon an email block falls back to. */
function editorSlashMenuIconOf(id: string): IconProps['as'] {
  if (Object.hasOwn(EDITOR_SLASH_MENU_ICONS, id)) return EDITOR_SLASH_MENU_ICONS[id];
  return id.startsWith(SMS_VARIABLE_ITEM) ? BracesIcon : BlocksIcon;
}

/** The list's accessible name, the English the web's `SlashMenu` names its list by, which no host's words set. */
const EDITOR_SLASH_MENU_LABEL = 'Blocks';

/**
 * The menu of what the `/` the author typed inserts: the items the content offers for the query typed after it,
 * in the content's order and groups, each inserting its block in place of the `/query` as it is pressed. It says
 * so while nothing matches.
 */
function EditorSlashMenu({ bridge, messages, onDone }: EditorPanelsContentProps): ReactNode {
  const items = bridge.snapshot?.slashItems ?? [];
  const insert = (id: string) => {
    bridge.run('insertSlashItem', { id } satisfies BridgeCommandArgs['insertSlashItem']);
    onDone();
  };
  return (
    <EditorMenu>
      {items.length === 0 ? (
        <EditorMenuEmpty>{editorWordsOf(messages).slashEmpty}</EditorMenuEmpty>
      ) : (
        <EditorMenuList label={EDITOR_SLASH_MENU_LABEL} items={items}>
          {(item) => (
            <EditorMenuItem item={item} onPress={() => insert(item.id)}>
              <Icon as={editorSlashMenuIconOf(item.id)} />
            </EditorMenuItem>
          )}
        </EditorMenuList>
      )}
    </EditorMenu>
  );
}

export { EditorSlashMenu };
