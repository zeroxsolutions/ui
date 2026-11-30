'use client';

import type { ComponentProps, ReactNode } from 'react';

import { isCurrentPage } from '@/registry/bases/base-ui/lib/current-page';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/registry/bases/base-ui/ui/sidebar';

/** A page of the docs, or a folder of them. */
interface GroupedSidebarNode {
  name: string;
  /** The page it links to; a folder with none only groups its children. */
  url?: string;
  /** What the folder holds; a page has none. */
  children?: GroupedSidebarNode[];
}

/** A run of pages the sidebar lists together, under a folder's name where they are in one. */
interface GroupedSidebarRun {
  name?: string;
  pages: { name: string; url: string }[];
}

/**
 * The tree's pages in the runs the sidebar lists, in tree order: a folder is a run under its name, its own page
 * first, and the folders inside it are runs of their own after it. A run with no page is dropped.
 */
function groupedSidebarRuns(tree: readonly GroupedSidebarNode[], folder?: GroupedSidebarNode): GroupedSidebarRun[] {
  let run: GroupedSidebarRun = {
    name: folder?.name,
    pages: folder?.url ? [{ name: folder.name, url: folder.url }] : [],
  };
  const runs = [run];
  for (const node of tree) {
    if (node.children) {
      runs.push(...groupedSidebarRuns(node.children, node));
      run = { pages: [] };
      runs.push(run);
    } else if (node.url) run.pages.push({ name: node.name, url: node.url });
  }
  return runs.filter(({ pages }) => pages.length > 0);
}

const [GroupedSidebarProvider, useGroupedSidebar] =
  createFamilyContext<readonly GroupedSidebarNode[]>('GroupedSidebar');

interface GroupedSidebarProps extends ComponentProps<typeof Sidebar> {
  /** The docs' pages and folders, in reading order. */
  tree: readonly GroupedSidebarNode[];
}

/**
 * The docs' page list, a `nav` named `Docs` unless `aria-label` names it, with the page being read marked. Given no
 * children it draws a `GroupedSidebarTree`, and nothing for a tree with no page; a host that adds groups of its own
 * composes them around one. Its list scrolls on its own and ends any scroll chain. It renders in the page's
 * `SidebarProvider`, as every sidebar does; where it sits and how tall it is are the host's.
 */
function GroupedSidebar({ tree, children, ...props }: GroupedSidebarProps): ReactNode {
  if (children === undefined && groupedSidebarRuns(tree).length === 0) return null;
  return (
    <GroupedSidebarProvider value={tree}>
      <Sidebar data-slot="grouped-sidebar" role="navigation" aria-label="Docs" collapsible="none" {...props}>
        <SidebarContent className="overscroll-none">{children ?? <GroupedSidebarTree />}</SidebarContent>
      </Sidebar>
    </GroupedSidebarProvider>
  );
}

/** The tree's groups, one per folder under its name, each page a link. */
function GroupedSidebarTree({ className, ...props }: Omit<ComponentProps<'div'>, 'children'>): ReactNode {
  const tree = useGroupedSidebar('GroupedSidebarTree');
  return (
    <div data-slot="grouped-sidebar-tree" className={cn('contents', className)} {...props}>
      {groupedSidebarRuns(tree).map((run) => (
        <GroupedSidebarSection key={run.pages[0]?.url}>
          {run.name ? <GroupedSidebarSectionLabel>{run.name}</GroupedSidebarSectionLabel> : null}
          <GroupedSidebarSectionContent>
            {run.pages.map((page) => (
              <GroupedSidebarItem key={page.url} href={page.url}>
                {page.name}
              </GroupedSidebarItem>
            ))}
          </GroupedSidebarSectionContent>
        </GroupedSidebarSection>
      ))}
    </div>
  );
}

/** A run of links, under a `GroupedSidebarSectionLabel` where it has a name. */
function GroupedSidebarSection(props: ComponentProps<typeof SidebarGroup>): ReactNode {
  return <SidebarGroup data-slot="grouped-sidebar-section" {...props} />;
}

/** A group's name. */
function GroupedSidebarSectionLabel(props: ComponentProps<typeof SidebarGroupLabel>): ReactNode {
  return <SidebarGroupLabel render={<div data-slot="grouped-sidebar-section-label" />} {...props} />;
}

/** A group's links, a list of `GroupedSidebarItem`s. */
function GroupedSidebarSectionContent(props: ComponentProps<typeof SidebarMenu>): ReactNode {
  return (
    <SidebarGroupContent>
      <SidebarMenu data-slot="grouped-sidebar-section-content" {...props} />
    </SidebarGroupContent>
  );
}

/** A page's link, the host's own, marked `aria-current="page"` while it is the page being read. A link to another site never is. */
function GroupedSidebarItem({ className, children, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link, usePathname } = useHost();
  const current = isCurrentPage(props.href, usePathname());
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={current}
        className={className}
        render={<Link data-slot="grouped-sidebar-item" aria-current={current ? 'page' : undefined} {...props} />}
      >
        {/* The recipe cuts the text of its last span; a host's own elements stay as they are composed. */}
        {typeof children === 'string' ? <span>{children}</span> : children}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export {
  GroupedSidebar,
  GroupedSidebarTree,
  GroupedSidebarSection,
  GroupedSidebarSectionLabel,
  GroupedSidebarSectionContent,
  GroupedSidebarItem,
};
export type { GroupedSidebarNode, GroupedSidebarProps };
