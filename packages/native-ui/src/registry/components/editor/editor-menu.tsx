import { useId, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type PressableProps,
  type ScrollViewProps,
  type ViewProps,
} from 'react-native';
import { KEEPS_CONTENT_FOCUS } from '../../lib/content-focus';
import { createFamilyContext } from '../../lib/family-context';
import { cn } from '../../lib/utils';
import { Empty, EmptyDescription } from '../../ui/empty';
import { Icon, type IconProps } from '../../ui/icon';
import { Item, ItemContent, ItemMedia } from '../../ui/item';

/** What the menu hands the parts drawn inside it. */
interface EditorMenuState {
  /** The prefix of every option's id. */
  id: string;
}

const [EditorMenuProvider, useEditorMenu] = createFamilyContext<EditorMenuState>('EditorMenu');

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
function EditorMenu({ className, style, children, ...props }: EditorMenuProps): ReactNode {
  const { height } = useWindowDimensions();
  const id = useId();
  return (
    <ScrollView
      keyboardShouldPersistTaps="always"
      className={cn('cn-editor-menu', className)}
      style={[{ maxHeight: height * EDITOR_MENU_WINDOW_SHARE }, style]}
      {...props}
    >
      <EditorMenuProvider value={{ id }}>{children}</EditorMenuProvider>
    </ScrollView>
  );
}

type EditorMenuListProps = ViewProps;

/**
 * The options, a list named by the `aria-label` a host gives it, holding `EditorMenuItem`s and whatever groups and
 * headings the host draws around them. A press on it leaves the content its focus on the web.
 */
function EditorMenuList({ className, ...props }: EditorMenuListProps): ReactNode {
  useEditorMenu('EditorMenuList');
  return <View role="list" className={className} {...KEEPS_CONTENT_FOCUS} {...props} />;
}

type EditorMenuItemProps = Omit<PressableProps, 'children'> & {
  /** What the option stands for, unique in its menu. */
  value: string;
  /** The option's icon, drawn on a tile before its content. */
  icon?: IconProps['as'];
  /** Its content, such as an `ItemTitle` over an `ItemDescription`. */
  children?: ReactNode;
};

/**
 * One option: a button, its icon, then its children. A press picks it through the host's `onPress`; `disabled`,
 * `role` and the option's accessible name are the host's to give.
 */
function EditorMenuItem({ value, icon, children, ...props }: EditorMenuItemProps): ReactNode {
  const { id } = useEditorMenu('EditorMenuItem');
  return (
    <Item asChild size="sm" className="cn-editor-menu-item">
      <Pressable role="button" nativeID={`${id}-${encodeURIComponent(value)}`} {...props}>
        {icon !== undefined && (
          <ItemMedia variant="icon" className="cn-editor-menu-media cn-editor-menu-tile">
            <Icon as={icon} />
          </ItemMedia>
        )}
        <ItemContent className="cn-editor-menu-content">{children}</ItemContent>
      </Pressable>
    </Item>
  );
}

/** What the menu says while it offers nothing, in its children. */
function EditorMenuEmpty({ children }: { children?: ReactNode }): ReactNode {
  useEditorMenu('EditorMenuEmpty');
  return (
    <Empty className="cn-editor-menu-empty">
      <EmptyDescription>{children}</EmptyDescription>
    </Empty>
  );
}

export { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList };
export type { EditorMenuItemProps, EditorMenuListProps, EditorMenuProps };
