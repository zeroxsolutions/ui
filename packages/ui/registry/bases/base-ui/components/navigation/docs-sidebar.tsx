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
interface DocsTreeNode {
  name: string;
  /** The page it links to; a folder with none only groups its children. */
  url?: string;
  /** What the folder holds; a page has none. */
  children?: DocsTreeNode[];
}

/** A run of pages the sidebar lists together, under a folder's name where they are in one. */
interface DocsSidebarRun {
  name?: string;
  pages: { name: string; url: string }[];
}

/**
 * The tree's pages in the runs the sidebar lists, in tree order: a folder is a run under its name, its own page
 * first, and the folders inside it are runs of their own after it. A run with no page is dropped.
 */
function docsSidebarRuns(tree: readonly DocsTreeNode[], folder?: DocsTreeNode): DocsSidebarRun[] {
  let run: DocsSidebarRun = { name: folder?.name, pages: folder?.url ? [{ name: folder.name, url: folder.url }] : [] };
  const runs = [run];
  for (const node of tree) {
    if (node.children) {
      runs.push(...docsSidebarRuns(node.children, node));
      run = { pages: [] };
      runs.push(run);
    } else if (node.url) run.pages.push({ name: node.name, url: node.url });
  }
  return runs.filter(({ pages }) => pages.length > 0);
}

const [DocsSidebarProvider, useDocsSidebar] = createFamilyContext<readonly DocsTreeNode[]>('DocsSidebar');

interface DocsSidebarProps extends ComponentProps<typeof Sidebar> {
  /** The docs' pages and folders, in reading order. */
  tree: readonly DocsTreeNode[];
}

/**
 * The docs' page list, a `nav` named `Docs` unless `aria-label` names it, with the page being read marked. Given no
 * children it draws a `DocsSidebarTree`, and nothing for a tree with no page; a host that adds groups of its own
 * composes them around one. Its list scrolls on its own and ends any scroll chain. It renders in the page's
 * `SidebarProvider`, as every sidebar does; where it sits and how tall it is are the host's.
 */
function DocsSidebar({ tree, children, ...props }: DocsSidebarProps): ReactNode {
  if (children === undefined && docsSidebarRuns(tree).length === 0) return null;
  return (
    <DocsSidebarProvider value={tree}>
      <Sidebar data-slot="docs-sidebar" role="navigation" aria-label="Docs" collapsible="none" {...props}>
        <SidebarContent className="overscroll-none">{children ?? <DocsSidebarTree />}</SidebarContent>
      </Sidebar>
    </DocsSidebarProvider>
  );
}

/** The tree's groups, one per folder under its name, each page a link. */
function DocsSidebarTree({ className, ...props }: Omit<ComponentProps<'div'>, 'children'>): ReactNode {
  const tree = useDocsSidebar('DocsSidebarTree');
  return (
    <div data-slot="docs-sidebar-tree" className={cn('contents', className)} {...props}>
      {docsSidebarRuns(tree).map((run) => (
        <DocsSidebarGroup key={run.pages[0]?.url}>
          {run.name ? <DocsSidebarGroupLabel>{run.name}</DocsSidebarGroupLabel> : null}
          <DocsSidebarGroupContent>
            {run.pages.map((page) => (
              <DocsSidebarItem key={page.url} href={page.url}>
                {page.name}
              </DocsSidebarItem>
            ))}
          </DocsSidebarGroupContent>
        </DocsSidebarGroup>
      ))}
    </div>
  );
}

/** A run of links, under a `DocsSidebarGroupLabel` where it has a name. */
function DocsSidebarGroup(props: ComponentProps<typeof SidebarGroup>): ReactNode {
  return <SidebarGroup data-slot="docs-sidebar-group" {...props} />;
}

/** A group's name. */
function DocsSidebarGroupLabel(props: ComponentProps<typeof SidebarGroupLabel>): ReactNode {
  return <SidebarGroupLabel render={<div data-slot="docs-sidebar-group-label" />} {...props} />;
}

/** A group's links, a list of `DocsSidebarItem`s. */
function DocsSidebarGroupContent(props: ComponentProps<typeof SidebarMenu>): ReactNode {
  return (
    <SidebarGroupContent>
      <SidebarMenu data-slot="docs-sidebar-group-content" {...props} />
    </SidebarGroupContent>
  );
}

/** A page's link, the host's own, marked `aria-current="page"` while it is the page being read. A link to another site never is. */
function DocsSidebarItem({ className, children, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link, usePathname } = useHost();
  const current = isCurrentPage(props.href, usePathname());
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={current}
        className={className}
        render={<Link data-slot="docs-sidebar-item" aria-current={current ? 'page' : undefined} {...props} />}
      >
        {/* The recipe cuts the text of its last span; a host's own elements stay as they are composed. */}
        {typeof children === 'string' ? <span>{children}</span> : children}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export {
  DocsSidebar,
  DocsSidebarTree,
  DocsSidebarGroup,
  DocsSidebarGroupLabel,
  DocsSidebarGroupContent,
  DocsSidebarItem,
};
export type { DocsTreeNode, DocsSidebarProps };
