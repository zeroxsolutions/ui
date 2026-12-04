import { Fragment, useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import type { MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { BridgeCommandArgs } from '@/components/editor/web/editor/native/protocol';
import { editorSlashIconOf } from '../../lib/editor-slash-icons';
import { editorWordsOf } from '../../lib/editor-words';
import { ItemDescription, ItemTitle } from '../../ui/item';
import { Text } from '../../ui/text';
import type { EditorPanelsContentProps } from './editor-panels';
import { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList } from './editor-menu';

/** The list's accessible name, as the web's `SlashMenu` names its list by default. */
const EDITOR_SLASH_MENU_LABEL = 'Blocks';

/** A run of items under one heading, in the content's order. */
interface EditorSlashMenuGroup {
  heading: string | undefined;
  items: MenuItemSnapshot[];
}

/** `items` in runs of one heading, as the content orders them. */
function editorSlashMenuGroupsOf(items: readonly MenuItemSnapshot[]): EditorSlashMenuGroup[] {
  const groups: EditorSlashMenuGroup[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last !== undefined && last.heading === item.group) last.items.push(item);
    else groups.push({ heading: item.group, items: [item] });
  }
  return groups;
}

/**
 * The menu of what the `/` the author typed inserts: the items the content offers for the query typed after it, in
 * the content's order, under the content's headings, each inserting its block in place of the `/query` as it is
 * pressed. While it is drawn the content is asked for the items with no query typed, as when the toolbar opens it.
 * It says `emptyText`, or the host's words, while nothing matches.
 */
function EditorSlashMenu({ bridge, messages, onDone, emptyText, label }: EditorPanelsContentProps): ReactNode {
  const { run } = bridge;
  useEffect(() => {
    run('setSlashQuery', { query: '' } satisfies BridgeCommandArgs['setSlashQuery']);
    return () => run('setSlashQuery', { query: null } satisfies BridgeCommandArgs['setSlashQuery']);
  }, [run]);

  const items = bridge.snapshot?.slashItems ?? [];
  const insert = (id: string) => {
    bridge.run('insertSlashItem', { id } satisfies BridgeCommandArgs['insertSlashItem']);
    onDone();
  };
  const row = (item: MenuItemSnapshot) => (
    <EditorMenuItem
      key={item.id}
      value={item.id}
      icon={editorSlashIconOf(item.id)}
      aria-label={item.label}
      disabled={!item.can}
      onPress={() => insert(item.id)}
    >
      <ItemTitle>{item.label}</ItemTitle>
      {item.description !== undefined && <ItemDescription numberOfLines={1}>{item.description}</ItemDescription>}
    </EditorMenuItem>
  );
  return (
    <EditorMenu>
      {items.length === 0 ? (
        <EditorMenuEmpty>{emptyText ?? editorWordsOf(messages).slashEmpty}</EditorMenuEmpty>
      ) : (
        <EditorMenuList aria-label={label ?? EDITOR_SLASH_MENU_LABEL}>
          {editorSlashMenuGroupsOf(items).map(({ heading, items: grouped }, index) =>
            heading === undefined ? (
              <Fragment key={index}>{grouped.map(row)}</Fragment>
            ) : (
              <View key={index} role="group" aria-label={heading}>
                <Text className="cn-combobox-label cn-combobox-label/text">{heading}</Text>
                {grouped.map(row)}
              </View>
            ),
          )}
        </EditorMenuList>
      )}
    </EditorMenu>
  );
}

export { EditorSlashMenu };
