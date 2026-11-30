'use client';

import type { ComponentProps, ReactNode } from 'react';

import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { buttonVariants } from '@/registry/bases/base-ui/ui/button';

/**
 * The bar across the top of a site, `--header-height` tall, 56px where the page sets none: its brand, its nav, then
 * its actions at the end. On a narrow phone it gives up the words in a `SplitHeaderLabel`. Where it stands, such as
 * `sticky top-0 z-50`, is the host's wrapper's.
 */
function SplitHeader({ className, children, ...props }: ComponentProps<'header'>): ReactNode {
  return (
    <header data-slot="split-header" className={cn('bg-background w-full', className)} {...props}>
      <div className="flex h-[var(--header-height,calc(var(--spacing)*14))] w-full items-center gap-1 px-4 *:data-[slot=split-header-actions]:ml-auto sm:gap-2 sm:px-6">
        {children}
      </div>
    </header>
  );
}

/** The site's name and mark, the host's link to the site's home. */
function SplitHeaderBrand({ className, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link } = useHost();
  return (
    <Link
      data-slot="split-header-brand"
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'sm' }),
        'max-sm:has-data-[slot=split-header-label]:min-w-9 max-sm:has-data-[slot=split-header-label]:shrink-9',
        className,
      )}
      {...props}
    />
  );
}

/**
 * The word beside an icon, in the brand or in a control of the nav. Below the small breakpoint, where the row has no
 * room for it, it is out of sight as a whole, never cut, and still names the control. The nav's goes first, then the
 * brand's.
 */
function SplitHeaderLabel({ className, children, ...props }: ComponentProps<'span'>): ReactNode {
  return (
    <span
      data-slot="split-header-label"
      className={cn('flex h-lh min-w-0 flex-wrap overflow-hidden', className)}
      {...props}
    >
      {/* Holds the one line that shows: a word too wide to stand beside it wraps to the next. */}
      <span aria-hidden className="h-lh" />
      <span>{children}</span>
    </span>
  );
}

/** Where the site's sections go, such as a `LinkNav`, which is the landmark. */
function SplitHeaderNav({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="split-header-nav"
      className={cn(
        // A word gives way whole at the first fraction of a pixel it lacks, so the factors are far apart.
        'flex items-center max-sm:has-data-[slot=split-header-label]:min-w-13 max-sm:has-data-[slot=split-header-label]:shrink-99999 max-sm:**:has-data-[slot=split-header-label]:max-w-full',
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
      className={cn('flex min-w-0 items-center gap-1 sm:gap-2', className)}
      {...props}
    />
  );
}

export { SplitHeader, SplitHeaderBrand, SplitHeaderLabel, SplitHeaderNav, SplitHeaderActions };
