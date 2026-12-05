'use client';

import * as React from 'react';

import { UnsavedIndicator } from '@/registry/bases/base-ui/components/feedback/unsaved-indicator';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { Item, ItemTitle } from '@/registry/bases/base-ui/ui/item';
import { XIcon, type XIconHandle } from '@/registry/bases/base-ui/icons/lucide/x-icon';

interface ClosableTabProps extends Omit<React.ComponentProps<typeof Item>, 'variant' | 'size'> {
  /** The tab whose content is on show; carried as `data-active`. */
  active?: boolean;
  /** The tab's content has unsaved changes; carried as `data-dirty`. */
  dirty?: boolean;
}

/** Whether the tab is on show, which its trigger reports as selected and keeps as the strip's one Tab stop. */
const ClosableTabContext = React.createContext({ active: false });

/**
 * One tab of a strip, with a button that closes it: an outline `Item` that hugs its content. It carries
 * `data-hovered` while a mouse or a pen rests on it, never for a finger. The consumer composes the parts
 * with upstream `ItemContent` and `ItemActions`, and places the tabs in a `ClosableTabList`:
 *
 *   <ClosableTabList aria-label="Open files">
 *     <ClosableTab active dirty>
 *       <ClosableTabTrigger aria-controls="page-panel" onClick={show}>
 *         <ItemContent><ClosableTabTitle>page.tsx</ClosableTabTitle></ItemContent>
 *       </ClosableTabTrigger>
 *       <ItemActions><ClosableTabCloseButton aria-label="Close page.tsx" onClick={close} /></ItemActions>
 *     </ClosableTab>
 *   </ClosableTabList>
 */
function ClosableTab({
  active = false,
  dirty = false,
  className,
  onPointerEnter,
  onPointerLeave,
  ...props
}: ClosableTabProps): React.ReactNode {
  const [hovered, setHovered] = React.useState(false);
  return (
    <ClosableTabContext.Provider value={{ active }}>
      <Item
        data-slot="closable-tab"
        data-active={active ? '' : undefined}
        data-dirty={dirty ? '' : undefined}
        data-hovered={hovered ? '' : undefined}
        variant="outline"
        size="xs"
        className={cn('cn-closable-tab-focus-ring group/closable-tab w-fit', className)}
        // Read from the pointer rather than CSS `:hover`, which Tailwind keeps behind `(hover: hover)`: that query
        // answers for the device's primary pointer, so a mouse on a tablet would never reveal the X, and a finger on a
        // touch laptop would leave it revealed after a tap.
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          if (event.pointerType !== 'touch') setHovered(true);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          setHovered(false);
        }}
        {...props}
      />
    </ClosableTabContext.Provider>
  );
}

/** What a strip hands its parts: a close button reports the tab it is closing, so the strip can keep the focus. */
interface ClosableTabListState {
  /** Called as `tab` closes; where the focus was in the strip, it moves to a neighbour once `tab` leaves the page. */
  closing(tab: HTMLElement): void;
}

const [ClosableTabListProvider, useClosableTabList] = createFamilyContext<ClosableTabListState>('ClosableTabList');

/** The strip's tabs, in document order. */
function closableTabTriggers(list: HTMLElement | null): HTMLElement[] {
  return [...(list?.querySelectorAll<HTMLElement>('[data-slot=closable-tab-trigger]') ?? [])];
}

/** Makes `stop` the strip's one Tab stop. */
function roveClosableTabs(tabs: readonly HTMLElement[], stop: HTMLElement | undefined): void {
  for (const tab of tabs) tab.tabIndex = tab === stop ? 0 : -1;
}

/**
 * The strip, of role `tablist`; name it with `aria-label` or `aria-labelledby`. It is one Tab stop: the tab the
 * keyboard left it on, else the tab on show, else the first. The arrow keys, Home and End move the focus along its
 * tabs, and Delete closes the focused one, as its close button does. When a tab that held the focus, or whose close
 * button did, closes, the focus moves to the tab after it, or the one before it at the end.
 */
function ClosableTabList({ className, onKeyDown, onFocus, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  const list = React.useRef<HTMLDivElement>(null);
  const last = React.useRef<HTMLElement | null>(null);
  const pending = React.useRef<{ tab: HTMLElement; index: number } | null>(null);

  // The tabs are the host's children, so the stop is set on the DOM after each render, as tabs come and go.
  React.useLayoutEffect(() => {
    const tabs = closableTabTriggers(list.current);
    const closed = pending.current;
    if (closed && !closed.tab.isConnected) {
      pending.current = null;
      const focused = document.activeElement;
      const next = tabs[Math.min(closed.index, tabs.length - 1)];
      if (next && (focused === null || focused === document.body)) {
        last.current = next;
        next.focus();
      }
    }
    const kept = last.current && tabs.includes(last.current) ? last.current : undefined;
    roveClosableTabs(tabs, kept ?? tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? tabs[0]);
  });

  const state = React.useMemo<ClosableTabListState>(
    () => ({
      closing(tab): void {
        const strip = list.current;
        const trigger = tab.querySelector<HTMLElement>('[data-slot=closable-tab-trigger]');
        if (!strip || !trigger || !strip.contains(document.activeElement)) return;
        pending.current = { tab, index: closableTabTriggers(strip).indexOf(trigger) };
      },
    }),
    [],
  );

  return (
    <ClosableTabListProvider value={state}>
      <div
        ref={list}
        data-slot="closable-tab-list"
        role="tablist"
        className={cn('cn-closable-tab-list flex items-center', className)}
        onFocus={(event) => {
          onFocus?.(event);
          const tabs = closableTabTriggers(list.current);
          if (!tabs.includes(event.target)) return;
          last.current = event.target;
          roveClosableTabs(tabs, event.target);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          const tabs = closableTabTriggers(list.current);
          const at = tabs.indexOf(event.target as HTMLElement);
          if (event.defaultPrevented || at === -1) return;
          if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
          if (event.key === 'Delete') {
            event.preventDefault();
            tabs[at]
              ?.closest('[data-slot=closable-tab]')
              ?.querySelector<HTMLElement>('[data-slot=closable-tab-close-button]')
              ?.click();
            return;
          }
          const step = CLOSABLE_TAB_STEPS[event.key];
          if (!step) return;
          event.preventDefault();
          tabs[step(at, tabs.length)]?.focus();
        }}
        {...props}
      />
    </ClosableTabListProvider>
  );
}

/** The keys that move the focus along a strip, each to the index of the tab it lands on. */
const CLOSABLE_TAB_STEPS: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/**
 * The tab itself, of role `tab`, holding the tab's content; its `onClick` shows the tab's content. It is selected
 * while the root is `active`, and Enter or Space activates it, as a click does. Its strip, a `ClosableTabList`,
 * decides which tab is the Tab stop and moves the focus along the tabs. Name its panel with `aria-controls`.
 * @throws {Error} outside a `ClosableTabList`
 */
function ClosableTabTrigger({ className, onKeyDown, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  useClosableTabList('ClosableTabTrigger');
  const { active } = React.useContext(ClosableTabContext);
  return (
    <div
      data-slot="closable-tab-trigger"
      role="tab"
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      className={cn('flex flex-1 cursor-pointer items-center self-stretch outline-none', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.currentTarget.click();
        }
      }}
      {...props}
    />
  );
}

/** The tab's name, muted until its tab is active. */
function ClosableTabTitle({ className, ...props }: React.ComponentProps<typeof ItemTitle>): React.ReactNode {
  return <ItemTitle data-slot="closable-tab-title" className={cn('cn-closable-tab-title', className)} {...props} />;
}

/**
 * The tab's trailing close control, named "Close" unless an `aria-label` is
 * given. It takes no Tab stop of its own: the keyboard closes the focused tab
 * with Delete, which clicks this button. On a dirty tab it shows the unsaved
 * dot, and the X takes its place while the tab is hovered or active, or while
 * the button has keyboard focus. A click never reaches the tab, so closing a
 * tab does not also activate it, and it tells the strip the tab is closing, so
 * the focus the tab held goes to a neighbour.
 * The X plays while the button is hovered or focused; a caller's pointer and
 * focus handlers still run. Both glyphs are always in the tree, and the
 * root's `data-dirty` / `group/closable-tab` decide which one shows.
 * @throws {Error} outside a `ClosableTabList`
 */
function ClosableTabCloseButton({
  className,
  onClick,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'children'>): React.ReactNode {
  const iconRef = React.useRef<XIconHandle>(null);
  const strip = useClosableTabList('ClosableTabCloseButton');

  return (
    <Button
      data-slot="closable-tab-close-button"
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label="Close"
      tabIndex={-1}
      className={cn('group/closable-tab-close-button', className)}
      onClick={(event) => {
        event.stopPropagation();
        const tab = event.currentTarget.closest<HTMLElement>('[data-slot=closable-tab]');
        if (tab) strip.closing(tab);
        onClick?.(event);
      }}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);
        iconRef.current?.startAnimation();
      }}
      onMouseLeave={(event) => {
        onMouseLeave?.(event);
        iconRef.current?.stopAnimation();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        iconRef.current?.startAnimation();
      }}
      onBlur={(event) => {
        onBlur?.(event);
        iconRef.current?.stopAnimation();
      }}
      {...props}
    >
      <UnsavedIndicator className="hidden group-data-dirty/closable-tab:block group-data-dirty/closable-tab:group-focus-visible/closable-tab-close-button:hidden group-data-dirty/closable-tab:group-data-active/closable-tab:hidden group-data-dirty/closable-tab:group-data-hovered/closable-tab:hidden" />
      <XIcon
        ref={iconRef}
        aria-hidden
        className="group-data-dirty/closable-tab:hidden group-data-dirty/closable-tab:group-focus-visible/closable-tab-close-button:block group-data-dirty/closable-tab:group-data-active/closable-tab:block group-data-dirty/closable-tab:group-data-hovered/closable-tab:block"
      />
    </Button>
  );
}

export { ClosableTab, ClosableTabList, ClosableTabTrigger, ClosableTabTitle, ClosableTabCloseButton };
export type { ClosableTabProps };
