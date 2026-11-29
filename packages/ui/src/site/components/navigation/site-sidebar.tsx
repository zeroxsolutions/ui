'use client';

import { ViewTransition, type ComponentProps, type ReactNode } from 'react';

import {
  DocsSidebar,
  DocsSidebarGroup,
  DocsSidebarGroupContent,
  DocsSidebarGroupLabel,
  DocsSidebarItem,
} from '../../../../registry/bases/base-ui/components/navigation/docs-sidebar';
import { useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { isCurrentPage } from '../../../../registry/bases/base-ui/lib/current-page';
import type { DocsPageGroup } from '../../lib/docs-pages';

interface SiteSidebarProps extends Omit<ComponentProps<typeof DocsSidebar>, 'tree'> {
  /** The docs' pages, in reading order. */
  groups: readonly DocsPageGroup[];
  /**
   * Names the current page's item for the sidebar's shared-element morph. Off for a copy of this
   * sidebar that can be mounted at the same time as another, such as the mobile sheet's: two
   * `ViewTransition`s sharing one name while both are mounted is a view-transition error.
   */
  activeViewTransition?: boolean;
}

/** The docs' page list, under the groups its children list first, such as the site's sections. */
function SiteSidebar({ groups, activeViewTransition = true, children, ...props }: SiteSidebarProps): ReactNode {
  const pathname = useHost().usePathname();

  return (
    <DocsSidebar data-slot="site-sidebar" tree={[]} {...props}>
      {children}
      {groups.map((group) => (
        <DocsSidebarGroup key={group.pages[0]?.url}>
          {group.name ? <DocsSidebarGroupLabel>{group.name}</DocsSidebarGroupLabel> : null}
          <DocsSidebarGroupContent>
            {group.pages.map((page) => {
              const item = (
                <DocsSidebarItem key={page.url} href={page.url}>
                  {page.name}
                </DocsSidebarItem>
              );
              // Wrapping only the current item means it remounts when a page becomes current; a route
              // change already moves focus to the new page, so losing it here costs nothing.
              return activeViewTransition && isCurrentPage(page.url, pathname) ? (
                // `enter`/`exit` "none": unpaired (no other page's active item shares this name, such
                // as navigating to "/" or "/blocks/base"), the browser would otherwise fade this
                // highlight in or out over a page that never had one. Paired with another page's,
                // `share` (left at its default) still morphs between them.
                <ViewTransition key={page.url} name="docs-sidebar-active" enter="none" exit="none">
                  {item}
                </ViewTransition>
              ) : (
                item
              );
            })}
          </DocsSidebarGroupContent>
        </DocsSidebarGroup>
      ))}
    </DocsSidebar>
  );
}

export { SiteSidebar };
