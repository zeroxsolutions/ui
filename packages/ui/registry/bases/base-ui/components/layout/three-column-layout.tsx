'use client';

import type { ComponentProps, CSSProperties, ReactNode } from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * A docs page's columns, each `--sidebar-width` wide but the page's own: the page list from the large breakpoint, the
 * page, and what stands beside it from the extra large one. A column left out takes no width. The columns are as tall
 * as the page, so a host makes one's content stay by wrapping it in an element that is `sticky`. A `GroupedSidebar` in
 * it reads the page's own `SidebarProvider`, which this renders none of.
 */
function ThreeColumnLayout({ className, style, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="three-column-layout"
      className={cn(
        'grid w-full grid-cols-[minmax(0,1fr)] lg:has-[>[data-slot=three-column-layout-sidebar]]:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] xl:has-[>[data-slot=three-column-layout-aside]]:grid-cols-[minmax(0,1fr)_var(--sidebar-width)] xl:has-[>[data-slot=three-column-layout-aside]]:has-[>[data-slot=three-column-layout-sidebar]]:grid-cols-[var(--sidebar-width)_minmax(0,1fr)_var(--sidebar-width)]',
        className,
      )}
      style={{ '--sidebar-width': 'calc(var(--spacing) * 72)', ...style } as CSSProperties}
      {...props}
    />
  );
}

/** The column for the page list, such as a `GroupedSidebar`, shown from the large breakpoint. */
function ThreeColumnLayoutSidebar({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div data-slot="three-column-layout-sidebar" className={cn('hidden min-w-0 lg:block', className)} {...props} />
  );
}

/** The column for the page, such as a `Article`. It is no landmark: the host's page has its own `main`. */
function ThreeColumnLayoutMain({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="three-column-layout-main" className={cn('min-w-0', className)} {...props} />;
}

/** The column beside the page, such as a `MarkerTableOfContents`'s, shown from the extra large breakpoint. */
function ThreeColumnLayoutAside({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="three-column-layout-aside" className={cn('hidden min-w-0 xl:block', className)} {...props} />;
}

export { ThreeColumnLayout, ThreeColumnLayoutSidebar, ThreeColumnLayoutMain, ThreeColumnLayoutAside };
