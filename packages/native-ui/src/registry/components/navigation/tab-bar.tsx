import { cva } from 'class-variance-authority';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type ComponentPropsWithRef,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useFocusVisible } from '../../lib/focus-visible';
import { Badge } from '../../ui/badge';
import { IconClassContext } from '../../ui/icon';
import { Text, TextClassContext } from '../../ui/text';
import { cn } from '../../lib/utils';

/** Which way the items run: `horizontal` in a row, `vertical` in a column. */
type TabBarOrientation = 'horizontal' | 'vertical';

/** Which labels show: every one, only the active item's, or none. A hidden label still names its item. */
type TabBarLabels = 'always' | 'selected' | 'none';

const tabBarVariants = cva('cn-tab-bar', {
  variants: {
    orientation: {
      horizontal: 'cn-tab-bar-orientation-horizontal flex-row items-center justify-between',
      vertical: 'cn-tab-bar-orientation-vertical flex-col',
    },
  },
});

interface TabBarContextValue {
  orientation: TabBarOrientation;
  labels: TabBarLabels;
}

const TabBarContext = createContext<TabBarContextValue | null>(null);

function useTabBar(): TabBarContextValue {
  const context = useContext(TabBarContext);
  if (!context) throw new Error('TabBar parts must be used within <TabBar>');
  return context;
}

interface TabBarItemContextValue {
  active: boolean;
  pressed: boolean;
  /** Whether the item holds keyboard focus, which its indicator rings where it has one. */
  focusVisible: boolean;
  setDescription: Dispatch<SetStateAction<string | undefined>>;
  setIndicated: Dispatch<SetStateAction<boolean>>;
}

const TabBarItemContext = createContext<TabBarItemContextValue | null>(null);

function useTabBarItem(): TabBarItemContextValue {
  const context = useContext(TabBarItemContext);
  if (!context) throw new Error('TabBarItem parts must be used within <TabBarItem>');
  return context;
}

type TabBarProps = ComponentPropsWithRef<typeof View> & {
  /** What the destinations are, such as `Main`. A string, because a screen reader reads it and the app translates it. */
  accessibilityLabel: string;
  /** Which way the items run; `horizontal`, a row, when omitted, or `vertical`, a column. */
  orientation?: TabBarOrientation;
  /** Which labels show; `always` when omitted. */
  labels?: TabBarLabels;
};

/**
 * A bar of top-level destinations. The host's view places it, such as `absolute inset-x-0 bottom-0` inside a
 * parent that fills the screen, and pads for the home indicator; the bar does not. A screen reader reads it as
 * a tab bar named by `accessibilityLabel`, and each destination is a `TabBarItem`, the current one `active`:
 *
 *   <TabBar accessibilityLabel="Main" labels="selected">
 *     <TabBarItem active onPress={() => go('home')}>
 *       <TabBarIndicator><TabBarIcon><Icon as={House} /></TabBarIcon></TabBarIndicator>
 *       <TabBarLabel>Home</TabBarLabel>
 *     </TabBarItem>
 *   </TabBar>
 *
 * It draws as the style draws a tab bar, with no blur.
 */
function TabBar({ orientation = 'horizontal', labels = 'always', className, ...props }: TabBarProps): ReactNode {
  const context = useMemo(() => ({ orientation, labels }), [orientation, labels]);
  return (
    <TabBarContext.Provider value={context}>
      <View
        // React Native maps tablist to no iOS trait; tabbar is the TabBar trait, under which VoiceOver
        // reads each item as a tab.
        accessibilityRole={Platform.OS === 'ios' ? 'tabbar' : 'tablist'}
        className={cn(tabBarVariants({ orientation }), className)}
        {...props}
      />
    </TabBarContext.Provider>
  );
}

type TabBarItemProps = ComponentProps<typeof Pressable> & {
  /** The destination on show: announced selected, its indicator tinted and its label primary. */
  active?: boolean;
};

/**
 * One destination, a `Pressable` with the tab role that calls `onPress`, so a router's navigation goes
 * there. Its name is its `TabBarLabel`, or `accessibilityLabel` where the label is hidden and you want
 * another. A `TabBarBadge` inside it becomes its `accessibilityHint` unless you pass one. Ringed while it holds
 * keyboard focus, unless a `TabBarIndicator` inside it carries the ring.
 */
function TabBarItem({
  active = false,
  accessibilityHint,
  accessibilityState,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  className,
  children,
  ...props
}: TabBarItemProps): ReactNode {
  const { orientation } = useTabBar();
  const [description, setDescription] = useState<string>();
  const [pressed, setPressed] = useState(false);
  const [indicated, setIndicated] = useState(false);
  const focus = useFocusVisible();
  const context = useMemo(
    () => ({ active, pressed, focusVisible: focus.focusVisible, setDescription, setIndicated }),
    [active, pressed, focus.focusVisible],
  );
  return (
    <TabBarItemContext.Provider value={context}>
      <TextClassContext.Provider value={active ? 'text-primary' : 'text-muted-foreground'}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ ...accessibilityState, selected: active }}
          accessibilityHint={accessibilityHint ?? description}
          className={cn(
            'cn-tab-bar-item items-center justify-center',
            orientation === 'horizontal' && 'flex-1',
            focus.focusVisible && !indicated && 'cn-tab-bar-item-focus-ring@focused',
            className,
          )}
          onFocus={(event) => {
            focus.onFocus(event);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            focus.onBlur();
            onBlur?.(event);
          }}
          onPressIn={(event) => {
            setPressed(true);
            onPressIn?.(event);
          }}
          onPressOut={(event) => {
            setPressed(false);
            onPressOut?.(event);
          }}
          {...props}
          // React Native lets an aria-* prop win over accessibilityState, so a caller's aria-selected
          // is overridden here, after their props.
          aria-selected={active}
        >
          {children}
        </Pressable>
      </TextClassContext.Provider>
    </TabBarItemContext.Provider>
  );
}

/**
 * The shape behind the icon: tinted while its item is active, muted while an
 * inactive item is pressed, and ringed in its item's place while the item holds keyboard focus. Holds the
 * `TabBarIcon` and any `TabBarBadge`.
 */
function TabBarIndicator({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  const { active, pressed, focusVisible, setIndicated } = useTabBarItem();
  useEffect(() => {
    setIndicated(true);
    return () => setIndicated(false);
  }, [setIndicated]);
  return (
    <View
      className={cn(
        'cn-tab-bar-indicator relative items-center justify-center',
        active ? 'cn-tab-bar-indicator@selected' : pressed && 'cn-tab-bar-indicator@pressed',
        focusVisible && 'cn-tab-bar-indicator-focus-ring@focused',
        className,
      )}
      {...props}
    />
  );
}

/**
 * Holds the destination's `Icon` at the style's size, in the item's colour, hidden from a screen reader, which reads
 * the label.
 */
function TabBarIcon({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return (
    <IconClassContext.Provider value="cn-tab-bar-icon">
      <View aria-hidden className={cn('cn-tab-bar-icon items-center justify-center', className)} {...props} />
    </IconClassContext.Provider>
  );
}

type TabBarBadgeProps = Omit<ComponentProps<typeof Badge>, 'variant' | 'children'> & {
  /** The count, such as `3`. */
  children: string | number;
  /**
   * The words a screen reader hears after the count, `new` when omitted, so `3` describes its item as
   * "3 new". A string because a screen reader reads it and an app translates it.
   */
  countLabel?: string;
};

/**
 * A destructive Badge at the indicator's top right holding a count. It is hidden from a screen reader
 * and becomes the item's `accessibilityHint`, so the item is heard as its name, then "3 new".
 * @throws {Error} when rendered outside a TabBarItem
 */
function TabBarBadge({ countLabel = 'new', className, children, ...props }: TabBarBadgeProps): ReactNode {
  const { setDescription } = useTabBarItem();
  const description = `${children} ${countLabel}`;

  useEffect(() => {
    setDescription(description);
    return () => setDescription(undefined);
  }, [description, setDescription]);

  return (
    <Badge variant="destructive" aria-hidden className={cn('absolute -top-1 left-1/2 ml-1', className)} {...props}>
      <Text>{children}</Text>
    </Badge>
  );
}

type TabBarLabelProps = ComponentPropsWithRef<typeof Text>;

/**
 * The destination's name, in the item colour. Where the bar's `labels` hides
 * it, it stays in the item, transparent and out of the layout, so it still names the item.
 */
function TabBarLabel({ className, ...props }: TabBarLabelProps): ReactNode {
  const { labels } = useTabBar();
  const { active } = useTabBarItem();
  const hidden = labels === 'none' || (labels === 'selected' && !active);
  return <Text className={cn('cn-tab-bar-label/text', hidden ? 'absolute opacity-0' : null, className)} {...props} />;
}

export { TabBar, TabBarBadge, TabBarIcon, TabBarIndicator, TabBarItem, TabBarLabel };
export type { TabBarBadgeProps, TabBarItemProps, TabBarLabels, TabBarLabelProps, TabBarOrientation, TabBarProps };
