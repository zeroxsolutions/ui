import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';
import type { MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { BridgeCommandArgs } from '@/components/editor/web/editor/native/protocol';
import { editorBlockMenuIconOf } from '../../lib/editor-block-menu-icons';
import { editorWordsOf } from '../../lib/editor-words';
import { cn } from '../../lib/utils';
import { ItemDescription, ItemTitle } from '../../ui/item';
import { Separator } from '../../ui/separator';
import { Text } from '../../ui/text';
import type { EditorPanelsContentProps } from './editor-panels';
import { EditorMenu, EditorMenuItem, EditorMenuList } from './editor-menu';

/** What the menu draws in an item's place: the item, or every item of its group under the group's name. */
type EditorBlockMenuEntry = { item: MenuItemSnapshot } | { group: string; items: MenuItemSnapshot[] };

/** `items` as the web's block menu draws them: a group where its first item stands, holding all of its items. */
function editorBlockMenuEntriesOf(items: readonly MenuItemSnapshot[]): EditorBlockMenuEntry[] {
  const entries: EditorBlockMenuEntry[] = [];
  for (const item of items) {
    const { group } = item;
    if (group === undefined) entries.push({ item });
    else if (!entries.some((entry) => 'group' in entry && entry.group === group)) {
      entries.push({ group, items: items.filter((candidate) => candidate.group === group) });
    }
  }
  return entries;
}

/**
 * The actions on the block whose grip the author tapped, as the web's block menu offers them: a group's items as
 * choices under its name, the block's current one checked, then each other item, a checkbox where the content says
 * so. An item that cannot run is disabled and says why where the content gave a reason. A press runs the item in the
 * content, with the item's own arguments, then closes the menu.
 */
function EditorBlockMenu({ bridge, messages, onDone, label }: EditorPanelsContentProps): ReactNode {
  const items = bridge.snapshot?.blockMenu ?? [];
  const press = (id: string) => {
    bridge.run('runBlockMenuItem', { id } satisfies BridgeCommandArgs['runBlockMenuItem']);
    onDone();
  };
  const row = (item: MenuItemSnapshot, role: 'button' | 'radio' | 'checkbox') => (
    <EditorMenuItem
      key={item.id}
      value={item.id}
      icon={editorBlockMenuIconOf(item.id)}
      role={role}
      aria-label={item.label}
      aria-checked={role === 'button' ? undefined : (item.active ?? false)}
      disabled={!item.can}
      onPress={() => press(item.id)}
    >
      <ItemTitle className={cn(item.destructive && 'cn-dropdown-menu-item/text@variant=destructive')}>
        {item.label}
      </ItemTitle>
      {item.disabledReason !== undefined && <ItemDescription numberOfLines={1}>{item.disabledReason}</ItemDescription>}
    </EditorMenuItem>
  );
  return (
    <EditorMenu>
      <EditorMenuList aria-label={label ?? editorWordsOf(messages).blockActions}>
        {editorBlockMenuEntriesOf(items).map((entry) =>
          'group' in entry ? (
            <View key={`group:${entry.group}`} role="radiogroup" aria-label={entry.group}>
              <Text className="cn-combobox-label cn-combobox-label/text">{entry.group}</Text>
              {entry.items.map((item) => row(item, 'radio'))}
            </View>
          ) : (
            <Fragment key={entry.item.id}>
              {entry.item.separatorBefore && <Separator />}
              {row(entry.item, entry.item.checkbox ? 'checkbox' : 'button')}
            </Fragment>
          ),
        )}
      </EditorMenuList>
    </EditorMenu>
  );
}

export { EditorBlockMenu };
