'use client';

import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../../registry/bases/base-ui/lib/utils';
// The vendored sidebar carries no client directive, so an app's layout, a server component, takes the provider here.
import { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';

/**
 * A page of the site, as tall as the window: its header, its `main`, then its footer. It holds the one
 * `SidebarProvider` the docs' sidebar and the header's mobile nav read.
 */
function SiteLayout({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <SidebarProvider>
      <div
        data-slot="site-layout"
        className={cn('bg-background relative z-10 flex min-h-svh w-full min-w-0 flex-col', className)}
        {...props}
      />
    </SidebarProvider>
  );
}

export { SiteLayout };
