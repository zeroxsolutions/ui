'use client';

import type { ComponentProps, CSSProperties, ReactNode } from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * A docs page's columns, each `--sidebar-width` wide but the page's own: the page list from the large breakpoint, the
 * page, and what stands beside it from the extra large one. A column left out takes no width. The columns are as
 * tall as the page, so a host makes one's content stay by wrapping it in an element that is `sticky`. A `GroupedSidebar`
 * in it reads the page's own `SidebarProvider`, which this renders none of.
 */
function DocsLayout({ className, style, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="docs-layout"
      className={cn(
        'grid w-full grid-cols-[minmax(0,1fr)] lg:has-[>[data-slot=docs-layout-sidebar]]:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] xl:has-[>[data-slot=docs-layout-aside]]:grid-cols-[minmax(0,1fr)_var(--sidebar-width)] xl:has-[>[data-slot=docs-layout-aside]]:has-[>[data-slot=docs-layout-sidebar]]:grid-cols-[var(--sidebar-width)_minmax(0,1fr)_var(--sidebar-width)]',
        className,
      )}
      style={{ '--sidebar-width': 'calc(var(--spacing) * 72)', ...style } as CSSProperties}
      {...props}
    />
  );
}

/** The column for the page list, such as a `GroupedSidebar`, shown from the large breakpoint. */
function DocsLayoutSidebar({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="docs-layout-sidebar" className={cn('hidden min-w-0 lg:block', className)} {...props} />;
}

/** The column for the page, such as a `Article`. It is no landmark: the host's page has its own `main`. */
function DocsLayoutMain({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="docs-layout-main" className={cn('min-w-0', className)} {...props} />;
}

/** The column beside the page, such as a `MarkerTableOfContents`'s, shown from the extra large breakpoint. */
function DocsLayoutAside({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="docs-layout-aside" className={cn('hidden min-w-0 xl:block', className)} {...props} />;
}

export { DocsLayout, DocsLayoutSidebar, DocsLayoutMain, DocsLayoutAside };
