'use client';

import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../../registry/bases/base-ui/lib/utils';
// The vendored sidebar carries no client directive, so an app's layout, a server component, takes the provider here.
import { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';

/**
 * A page of the site, as tall as the window, which places its parts: a `SiteLayoutHeader` kept at the top, a
 * `SiteLayoutMain` that takes the rest, then a `SiteLayoutFooter`. It holds the one `SidebarProvider` the docs'
 * sidebar and the header's mobile nav read.
 */
function SiteLayout({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <SidebarProvider>
      <div
        data-slot="site-layout"
        className={cn(
          'bg-background relative z-10 flex min-h-svh w-full min-w-0 flex-col *:data-[slot=site-layout-header]:sticky *:data-[slot=site-layout-header]:top-0 *:data-[slot=site-layout-header]:z-50 *:data-[slot=site-layout-main]:flex-1 has-data-site-page:[--site-layout-footer-display:none]',
          className,
        )}
        {...props}
      />
    </SidebarProvider>
  );
}

/**
 * Where the header stands. Named so its own snapshot always paints over the column's rather than under it, in case
 * a content difference moves the column's box into the header's screen position.
 */
function SiteLayoutHeader({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="site-layout-header"
      className={cn('[view-transition-name:site-layout-header]', className)}
      {...props}
    />
  );
}

/** The page's `main`; a `SiteDocs` in it is as tall as it is. */
function SiteLayoutMain({ className, ...props }: ComponentProps<'main'>): ReactNode {
  return (
    <main
      data-slot="site-layout-main"
      className={cn('flex min-h-0 flex-col *:data-[slot=site-docs]:flex-1', className)}
      {...props}
    />
  );
}

/** Where the footer stands. A docs page shows none, as upstream's shows none. */
function SiteLayoutFooter({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="site-layout-footer"
      // The layout's own `:has()` hides it through a property: `group-has-*`, which styles the footer off an ancestor,
      // has the browser restyle everything in that ancestor on each element a demo adds or removes.
      className={cn('[display:var(--site-layout-footer-display,block)]', className)}
      {...props}
    />
  );
}

export { SiteLayout, SiteLayoutFooter, SiteLayoutHeader, SiteLayoutMain };
