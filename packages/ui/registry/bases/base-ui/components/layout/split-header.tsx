'use client';

import type { ComponentProps, ReactNode } from 'react';

import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { buttonVariants } from '@/registry/bases/base-ui/ui/button';

/**
 * The bar across the top of a site, `--header-height` tall, 56px where the page sets none: its brand, its nav, then
 * its actions at the end. Where it stands, such as `sticky top-0 z-50`, is the host's wrapper's.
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
      className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), className)}
      {...props}
    />
  );
}

/** Where the site's sections go, such as a `MainNav`, which is the landmark. */
function SplitHeaderNav({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="split-header-nav" className={cn('flex items-center', className)} {...props} />;
}

/** The controls at the bar's end, such as a `SearchDialog` and a `ModeSwitcher`. */
function SplitHeaderActions({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="split-header-actions"
      className={cn('flex min-w-0 items-center gap-1 sm:gap-2', className)}
      {...props}
    />
  );
}

export { SplitHeader, SplitHeaderBrand, SplitHeaderNav, SplitHeaderActions };
