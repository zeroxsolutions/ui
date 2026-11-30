'use client';

import type { ComponentProps, ReactNode } from 'react';

import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { buttonVariants } from '@/registry/bases/base-ui/ui/button';

/**
 * The bar across the top of a page, `--header-height` tall, 56px where the page sets none, or as tall as a control that
 * is taller: its brand, its nav, then its actions at the end. As the bar narrows, the words in a `SplitHeaderLabel` give
 * way, then it scrolls sideways by itself; no control is drawn over another. It clips what is drawn outside it, so a
 * popup in it needs a portal. Where it stands, such as `sticky top-0 z-50`, is the host's wrapper's.
 */
function SplitHeader({ className, children, ...props }: ComponentProps<'header'>): ReactNode {
  return (
    <header data-slot="split-header" className={cn('bg-background w-full', className)} {...props}>
      <div
        className={cn(
          // Positioned, so that what a control hides by placing it off the flow scrolls with the bar, not the page.
          'relative flex w-full items-center gap-1 overflow-x-auto overflow-y-hidden px-4 sm:gap-2 sm:px-6',
          // A browser leaves a focused control that shows in part where it is; no control is ever in view within this.
          'scroll-px-[50%]',
          // An item of no width holds the height, so that a scrollbar is added to it and a taller control is not cut.
          'before:-me-1 before:h-[var(--header-height,calc(var(--spacing)*14))] sm:before:-me-2',
          '*:data-[slot=split-header-actions]:ml-auto',
        )}
      >
        {children}
      </div>
    </header>
  );
}

/** A name and its mark, the host's link to its home. */
function SplitHeaderBrand({ className, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link } = useHost();
  return (
    <Link
      data-slot="split-header-brand"
      className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'shrink-9', className)}
      {...props}
    />
  );
}

/**
 * The word beside an icon, in the brand or in a control of the nav. Where the row has no room for it, it is out of
 * sight as a whole, never cut, and still names the control. The nav's goes first, then the brand's.
 */
function SplitHeaderLabel({ className, children, ...props }: ComponentProps<'span'>): ReactNode {
  return (
    <span
      data-slot="split-header-label"
      // A grid item that hides its overflow has no least width, so its word is no part of its control's own.
      className={cn('grid h-lh', className)}
      {...props}
    >
      <span className="flex h-lh flex-wrap overflow-hidden">
        {/* Holds the one line that shows: a word too wide to stand beside it wraps to the next. */}
        <span aria-hidden className="h-lh" />
        <span>{children}</span>
      </span>
    </span>
  );
}

/** Where the sections go, such as a `LinkNav`, which is the landmark. */
function SplitHeaderNav({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="split-header-nav"
      className={cn(
        // A word gives way whole at the first fraction of a pixel it lacks, so the factors are far apart.
        'flex shrink-99999 items-center **:has-data-[slot=split-header-label]:shrink',
        className,
      )}
      {...props}
    />
  );
}

/** The controls at the bar's end, such as a `SearchDialog` and a `ThemeToggle`. */
function SplitHeaderActions({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="split-header-actions"
      className={cn('flex shrink-0 items-center gap-1 sm:gap-2', className)}
      {...props}
    />
  );
}

export { SplitHeader, SplitHeaderBrand, SplitHeaderLabel, SplitHeaderNav, SplitHeaderActions };
