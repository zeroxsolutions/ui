'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Badge } from '@/registry/bases/base-ui/ui/badge';

/** Which way the items run: `horizontal` in a row, `vertical` in a column. */
type TabBarOrientation = 'horizontal' | 'vertical';

/** Which labels show: every one, only the active item's, or none. A hidden label is still read. */
type TabBarLabels = 'always' | 'selected' | 'none';

const tabBarVariants = cva('cn-tab-bar group/tab-bar text-foreground flex', {
  variants: {
    orientation: {
      horizontal:
        'cn-tab-bar-orientation-horizontal flex-row items-center justify-between *:data-[slot=tab-bar-item]:flex-1',
      vertical: 'cn-tab-bar-orientation-vertical flex-col',
    },
  },
});

interface TabBarItemContextValue {
  badgeId: string;
}

const TabBarItemContext = React.createContext<TabBarItemContextValue | null>(null);

function useTabBarItem(): TabBarItemContextValue {
  const context = React.useContext(TabBarItemContext);
  if (!context) throw new Error('TabBarItem parts must be used within <TabBarItem>');
  return context;
}

interface TabBarProps extends React.ComponentProps<'nav'> {
  /** What the destinations are, such as `Main`; it names the landmark among the page's others. */
  'aria-label': string;
  /** Which way the items run; `horizontal`, a row, when omitted, or `vertical`, a column. */
  orientation?: TabBarOrientation;
  /** Which labels show; `always` when omitted. */
  labels?: TabBarLabels;
}

/**
 * A bar of top-level destinations, a `nav` landmark named by `aria-label`, drawn as the style draws
 * it. The host's wrapper places it, such as `fixed inset-x-0 bottom-0 z-50`. Each destination is a `TabBarItem`,
 * and the current one is `active`:
 *
 *   <TabBar aria-label="Main" labels="selected">
 *     <TabBarItem render={<Link href="/" />} active>
 *       <TabBarIndicator><TabBarIcon><House /></TabBarIcon></TabBarIndicator>
 *       <TabBarLabel>Home</TabBarLabel>
 *     </TabBarItem>
 *   </TabBar>
 *
 * Carries `data-orientation` and `data-labels`.
 */
function TabBar({ orientation = 'horizontal', labels = 'always', className, ...props }: TabBarProps): React.ReactNode {
  return (
    <nav
      data-slot="tab-bar"
      data-orientation={orientation}
      data-labels={labels}
      className={cn(tabBarVariants({ orientation }), className)}
      {...props}
    />
  );
}

interface TabBarItemProps extends useRender.ComponentProps<'a'> {
  /** The destination on show: `aria-current="page"`, the lit indicator, and the label kept by `labels="selected"`. */
  active?: boolean;
}

/**
 * One destination, an `<a>` unless `render` passes the router's own link, such as
 * `render={<Link href="/inbox" />}`, so it navigates on the client. Its name is its `TabBarLabel`, and a
 * `TabBarBadge` describes it. Ringed while it has keyboard focus, unless a `TabBarIndicator` inside
 * it carries the ring. Carries `data-active` when active.
 */
function TabBarItem({ active = false, className, render, ...props }: TabBarItemProps): React.ReactNode {
  const badgeId = React.useId();
  const context = React.useMemo(() => ({ badgeId }), [badgeId]);
  const element = useRender({
    defaultTagName: 'a',
    render,
    props: {
      'data-slot': 'tab-bar-item',
      ...mergeProps<'a'>(
        {
          'aria-current': active ? 'page' : undefined,
          className: cn(
            'cn-tab-bar-item cn-tab-bar-item-focus-ring group/tab-bar-item text-muted-foreground relative flex flex-col items-center justify-center outline-none select-none has-data-[slot=tab-bar-indicator]:focus-visible:ring-0 data-active:text-primary',
            className,
          ),
        },
        props,
        // An id that names no element adds nothing to the description, so an item without a badge is not
        // described.
        { 'aria-describedby': [props['aria-describedby'], badgeId].filter(Boolean).join(' ') },
      ),
    },
    state: { active },
    stateAttributesMapping: { active: (value) => (value ? { 'data-active': '' } : null) },
  });
  return <TabBarItemContext.Provider value={context}>{element}</TabBarItemContext.Provider>;
}

/**
 * The shape behind the icon: tinted while its item is active, muted while pressed, and ringed while the item has
 * keyboard focus. Holds the `TabBarIcon` and any `TabBarBadge`.
 */
function TabBarIndicator({ className, ...props }: React.ComponentProps<'span'>): React.ReactNode {
  return (
    <span
      data-slot="tab-bar-indicator"
      className={cn(
        'cn-tab-bar-indicator cn-tab-bar-indicator-focus-ring relative flex items-center justify-center transition-colors',
        className,
      )}
      {...props}
    />
  );
}

/** Holds the destination's glyph, at the style's size, hidden from a screen reader, which reads the label. */
function TabBarIcon({ className, ...props }: React.ComponentProps<'span'>): React.ReactNode {
  return (
    <span
      data-slot="tab-bar-icon"
      aria-hidden
      className={cn('cn-tab-bar-icon flex items-center justify-center [&_svg]:shrink-0', className)}
      {...props}
    />
  );
}

interface TabBarBadgeProps extends Omit<React.ComponentProps<typeof Badge>, 'variant'> {
  /**
   * The words a screen reader hears after the count, `new` when omitted, so `3` describes its item as
   * "3 new". A string because a screen reader reads it and an app translates it.
   */
  countLabel?: string;
}

/**
 * Upstream's destructive `Badge` at the indicator's top right, holding a count. It is kept out of the
 * item's name and describes the item instead, so a screen reader hears "Inbox, link, 3 new".
 */
function TabBarBadge({ countLabel = 'new', className, children, ...props }: TabBarBadgeProps): React.ReactNode {
  const { badgeId } = useTabBarItem();
  return (
    <Badge
      data-slot="tab-bar-badge"
      id={badgeId}
      variant="destructive"
      aria-hidden
      className={cn('absolute -top-1 left-1/2 ml-1', className)}
      {...props}
    >
      {children}
      <span className="sr-only"> {countLabel}</span>
    </Badge>
  );
}

/**
 * The destination's name. Where the bar's `labels` hides it, it is visually
 * hidden and still names the item.
 */
function TabBarLabel({ className, ...props }: React.ComponentProps<'span'>): React.ReactNode {
  return (
    <span
      data-slot="tab-bar-label"
      className={cn(
        'cn-tab-bar-label group-data-[labels=none]/tab-bar:sr-only group-data-[labels=selected]/tab-bar:group-not-data-active/tab-bar-item:sr-only',
        className,
      )}
      {...props}
    />
  );
}

export { TabBar, TabBarItem, TabBarIndicator, TabBarIcon, TabBarBadge, TabBarLabel };
export type { TabBarOrientation, TabBarLabels };
