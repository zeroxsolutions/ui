'use client';

import { isMatch } from '@zeroxsolutions/routing';
import type { Root } from 'fumadocs-core/page-tree';
import { ViewTransition } from 'react';
import type { ComponentProps, ReactNode } from 'react';

import { useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { isExternal, pageTreeGroups } from '../../lib/page-tree';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '../../../../registry/bases/base-ui/ui/sidebar';

interface DocsSidebarProps extends ComponentProps<typeof Sidebar> {
  /** The docs page tree; its separators and folders become the sidebar's groups. */
  tree: Root;
  /** Groups listed above the docs' own, such as the site's sections on a narrow screen. */
  children?: ReactNode;
  /**
   * Names the current page's button for the sidebar's shared-element morph. Off for a copy of this
   * sidebar that can be mounted at the same time as another, such as the mobile sheet's: two
   * `ViewTransition`s sharing one name while both are mounted is a view-transition error.
   */
  activeViewTransition?: boolean;
}

/**
 * The docs' page list, grouped as the content's `meta.json` files order it, with the current page
 * marked; a link to another site is listed and never marked. Its list scrolls on its own and ends any
 * scroll chain, so wheeling past the list's end leaves the page where it is. Where it sits, and how
 * tall it is, is the caller's: `className` places the column.
 */
function DocsSidebar({ tree, children, activeViewTransition = true, ...props }: DocsSidebarProps): ReactNode {
  const { Link, usePathname } = useHost();
  const pathname = usePathname();

  return (
    <Sidebar data-slot="docs-sidebar" role="navigation" aria-label="Docs" collapsible="none" {...props}>
      <SidebarContent className="overscroll-none">
        {children}
        {pageTreeGroups(tree).map((group) => (
          <SidebarGroup key={group.pages[0]?.url}>
            {group.name ? <SidebarGroupLabel>{group.name}</SidebarGroupLabel> : null}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.pages.map((page) => {
                  const current = !isExternal(page) && isMatch(page.url, pathname);
                  const button = (
                    <SidebarMenuButton
                      isActive={current}
                      render={<Link href={page.url} aria-current={current ? 'page' : undefined} />}
                    >
                      {page.name}
                    </SidebarMenuButton>
                  );
                  return (
                    <SidebarMenuItem key={page.url}>
                      {/* Wrapping only the active button means it remounts when a page becomes
                          current; a route change already moves focus to the new page, so losing it
                          here on the sidebar link costs nothing. */}
                      {current && activeViewTransition ? (
                        // `enter`/`exit` "none": unpaired (no other page's active item shares this
                        // name, such as navigating to "/" or "/blocks/base"), the browser would otherwise
                        // fade this highlight in or out over a page that never had one. Paired with
                        // another page's, `share` (left at its default) still morphs between them.
                        <ViewTransition name="docs-sidebar-active" enter="none" exit="none">
                          {button}
                        </ViewTransition>
                      ) : (
                        button
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

// The vendored sidebar module carries no 'use client' (components.json has `rsc: false`), so the docs
// layout, a server component, takes the provider through this client module rather than from it directly.
export { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';
export { DocsSidebar };
