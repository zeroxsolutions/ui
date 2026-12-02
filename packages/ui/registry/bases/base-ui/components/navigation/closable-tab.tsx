'use client';

import * as React from 'react';

import { UnsavedIndicator } from '@/registry/bases/base-ui/components/feedback/unsaved-indicator';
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
 * with upstream `ItemContent` and `ItemActions`, and places the tabs in an element of role `tablist`:
 *
 *   <ClosableTab active dirty>
 *     <ClosableTabTrigger aria-controls="page-panel" onClick={show}>
 *       <ItemContent><ClosableTabTitle>page.tsx</ClosableTabTitle></ItemContent>
 *     </ClosableTabTrigger>
 *     <ItemActions><ClosableTabCloseButton aria-label="Close page.tsx" onClick={close} /></ItemActions>
 *   </ClosableTab>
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

/** The keys that move the focus along a strip, each to the index of the tab it lands on. */
const CLOSABLE_TAB_STEPS: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/**
 * The tab itself, of role `tab`, holding the tab's content; its `onClick` shows the tab's content. It is selected
 * while the root is `active`, and only the active tab takes the Tab key's stop, so a strip is one stop. The arrow
 * keys, Home and End move the focus along the tabs of the nearest `tablist`, and Enter or Space activates the focused
 * one, as a click does. Name its panel with `aria-controls`.
 */
function ClosableTabTrigger({ className, onKeyDown, ...props }: React.ComponentProps<'div'>): React.ReactNode {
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
          return;
        }
        const step = CLOSABLE_TAB_STEPS[event.key];
        const tabs = [
          ...(event.currentTarget
            .closest('[role=tablist]')
            ?.querySelectorAll<HTMLElement>('[data-slot=closable-tab-trigger]') ?? []),
        ];
        if (!step || tabs.length === 0) return;
        event.preventDefault();
        tabs[step(Math.max(tabs.indexOf(event.currentTarget), 0), tabs.length)]?.focus();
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
 * given. On a dirty tab it shows the unsaved dot, and the X takes its place
 * while the tab is hovered or active, or while the button has keyboard focus.
 * A click never reaches the tab, so closing a tab does not also activate it.
 * The X plays while the button is hovered or focused; a caller's pointer and
 * focus handlers still run. Both glyphs are always in the tree, and the
 * root's `data-dirty` / `group/closable-tab` decide which one shows.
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

  return (
    <Button
      data-slot="closable-tab-close-button"
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label="Close"
      className={cn('group/closable-tab-close-button', className)}
      onClick={(event) => {
        event.stopPropagation();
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

export { ClosableTab, ClosableTabTrigger, ClosableTabTitle, ClosableTabCloseButton };
export type { ClosableTabProps };
