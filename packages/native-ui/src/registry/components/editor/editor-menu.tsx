import { Fragment, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ScrollViewProps, type ViewProps } from 'react-native';
import type { MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { KEEPS_CONTENT_FOCUS } from '../../lib/content-focus';
import { cn } from '../../lib/utils';
import { Empty, EmptyDescription } from '../../ui/empty';
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '../../ui/item';
import { Separator } from '../../ui/separator';
import { Text } from '../../ui/text';

/**
 * The share of the window's height a menu takes at most before it scrolls, so a menu that rides on the keyboard or
 * hangs from the caret leaves the text being typed in sight.
 */
const EDITOR_MENU_WINDOW_SHARE = 1 / 3;

type EditorMenuProps = ScrollViewProps;

/**
 * A menu of rows to pick from, as the slash menu and the block menu draw them: an `EditorMenuList` of
 * `EditorMenuItem`s, or an `EditorMenuEmpty` while nothing is offered, scrolled once it is taller than a third of
 * the window. A press on a row lands while the keyboard is up.
 */
function EditorMenu({ className, style, ...props }: EditorMenuProps): ReactNode {
  const { height } = useWindowDimensions();
  return (
    <ScrollView
      keyboardShouldPersistTaps="always"
      className={cn('cn-editor-menu', className)}
      style={[{ maxHeight: height * EDITOR_MENU_WINDOW_SHARE }, style]}
      {...props}
    />
  );
}

interface EditorMenuListProps extends Omit<ViewProps, 'children'> {
  /** The list's accessible name. */
  label: string;
  /** The rows, in the content's order; a run of rows of one `group` is headed by its name. */
  items: readonly MenuItemSnapshot[];
  /** Draws one row, as an `EditorMenuItem`. */
  children(item: MenuItemSnapshot): ReactNode;
}

/** A run of rows that share a group, or none. */
interface EditorMenuRun {
  group: string | undefined;
  items: MenuItemSnapshot[];
}

/**
 * The rows, a list named by `label`: each run of rows of one group in a group named by its heading, in the order
 * the content sends them. A press on it leaves the content its focus on the web.
 */
function EditorMenuList({ label, items, children, className, ...props }: EditorMenuListProps): ReactNode {
  const runs: EditorMenuRun[] = [];
  for (const item of items) {
    const last = runs.at(-1);
    if (last !== undefined && last.group === item.group) last.items.push(item);
    else runs.push({ group: item.group, items: [item] });
  }
  return (
    <View role="list" aria-label={label} className={className} {...KEEPS_CONTENT_FOCUS} {...props}>
      {runs.map((run, index) => {
        const rows = run.items.map((item) => <Fragment key={item.id}>{children(item)}</Fragment>);
        return run.group === undefined ? (
          <Fragment key={index}>{rows}</Fragment>
        ) : (
          <View key={index} role="group" aria-label={run.group}>
            <Text className="cn-combobox-label cn-combobox-label/text">{run.group}</Text>
            {rows}
          </View>
        );
      })}
    </View>
  );
}

interface EditorMenuItemProps {
  /**
   * The row as the content reports it: its name and description, whether it can run and why not, whether it
   * holds at the caret, and whether a rule opens a group before it.
   */
  item: MenuItemSnapshot;
  /** Runs the row's action. */
  onPress(): void;
  /** The row's icon. */
  children?: ReactNode;
}

/**
 * One row, named by the item's label over its description: a button, or a checkbox checked while the item holds at
 * the caret. A row that cannot run is disabled and says why where the content gave a reason; a destructive one is
 * drawn as a menu draws a destructive item.
 */
function EditorMenuItem({ item, onPress, children }: EditorMenuItemProps): ReactNode {
  const disabled = !item.can || item.disabledReason !== undefined;
  const reason = item.disabledReason ?? item.description;
  return (
    <>
      {item.separatorBefore && <Separator decorative={false} />}
      <Item asChild size="sm" className="cn-editor-menu-item">
        <Pressable
          role={item.checkbox ? 'checkbox' : 'button'}
          aria-label={item.label}
          aria-checked={item.checkbox ? (item.active ?? false) : undefined}
          aria-selected={!item.checkbox && item.active ? true : undefined}
          aria-disabled={disabled}
          disabled={disabled}
          onPress={onPress}
        >
          {children != null && (
            <ItemMedia variant="icon" className="cn-editor-menu-media cn-editor-menu-tile">
              {children}
            </ItemMedia>
          )}
          <ItemContent className="cn-editor-menu-content">
            <ItemTitle className={cn(item.destructive && 'cn-dropdown-menu-item/text@variant=destructive')}>
              {item.label}
            </ItemTitle>
            {reason !== undefined && <ItemDescription numberOfLines={1}>{reason}</ItemDescription>}
          </ItemContent>
        </Pressable>
      </Item>
    </>
  );
}

/** What the menu says while it offers nothing, in its children. */
function EditorMenuEmpty({ children }: { children?: ReactNode }): ReactNode {
  return (
    <Empty className="cn-editor-menu-empty">
      <EmptyDescription>{children}</EmptyDescription>
    </Empty>
  );
}

export { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList };
export type { EditorMenuItemProps, EditorMenuListProps, EditorMenuProps };
