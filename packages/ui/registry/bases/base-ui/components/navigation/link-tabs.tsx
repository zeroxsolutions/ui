'use client';

import { Suspense, type ComponentProps, type ReactNode } from 'react';

import { useHydrated } from '@/registry/bases/base-ui/hooks/use-hydrated';
import { isCurrentPage } from '@/registry/bases/base-ui/lib/current-page';
import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { tabsListVariants } from '@/registry/bases/base-ui/ui/tabs';

interface LinkTabsProps extends ComponentProps<'nav'> {
  /** Names what the links choose between. */
  'aria-label': string;
  /** The tabs list's look: `default` a filled track the current link sits raised on, `line` an underline. */
  variant?: 'default' | 'line';
}

/**
 * A row of links to one page in each of its variants, such as its platform or its version, drawn as the style's
 * tabs. They move the reader rather than switch a panel, so they are links in a `nav`, never a `tablist`.
 */
function LinkTabs({ variant = 'default', className, children, ...props }: LinkTabsProps): ReactNode {
  return (
    // The tabs root's group and orientation, which the list's and the triggers' recipes read.
    <nav
      data-slot="link-tabs"
      data-orientation="horizontal"
      data-horizontal=""
      className={cn('group/tabs flex', className)}
      {...props}
    >
      <div data-slot="link-tabs-list" data-variant={variant} className={tabsListVariants({ variant })}>
        {children}
      </div>
    </nav>
  );
}

interface LinkTabsItemProps extends ComponentProps<Host['Link']> {
  /** Whether the page is this variant; left out, it is while the link leads to the page being read. */
  current?: boolean;
  /** Whether the link carries the page's own query to the variant, such as a search or a filter; it does not when omitted. */
  keepSearch?: boolean;
  /**
   * Whether following it loads a new document, for a page another app serves: a plain anchor rather than the host's
   * link, which would route on the client to a page its app does not have. The host's link when omitted.
   */
  reloadDocument?: boolean;
}

/** One variant's link, drawn as a tab, `aria-current="page"` and `data-active` while the page is that variant. */
function LinkTabsItem({ keepSearch = false, ...props }: LinkTabsItemProps): ReactNode {
  if (!keepSearch) return <LinkTabsLink data-slot="link-tabs-item" {...props} />;
  return (
    // Until the query is read on the client, a page rendered ahead of its request holds none.
    <Suspense fallback={<LinkTabsLink data-slot="link-tabs-item" {...props} />}>
      <LinkTabsSearchLink data-slot="link-tabs-item" {...props} />
    </Suspense>
  );
}

/** The link with the page's query, which the pass that hydrates leaves out as the server's markup did. */
function LinkTabsSearchLink({ href, ...props }: LinkTabsItemProps): ReactNode {
  const search = useHost().useSearchParams().toString();
  const kept = useHydrated() && search !== '';
  return <LinkTabsLink data-slot="link-tabs-item" href={kept ? `${href}?${search}` : href} {...props} />;
}

function LinkTabsLink({ current, reloadDocument = false, className, ...props }: LinkTabsItemProps): ReactNode {
  const { Link, usePathname } = useHost();
  const here = isCurrentPage(props.href, usePathname());
  const active = current ?? here;
  const Anchor = reloadDocument ? 'a' : Link;
  return (
    <Anchor
      data-slot="link-tabs-item"
      data-active={active ? '' : undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'cn-tabs-trigger relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 transition-all hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
        'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent',
        'data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:-bottom-1.25 group-data-horizontal/tabs:after:h-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100',
        className,
      )}
      {...props}
    />
  );
}

export { LinkTabs, LinkTabsItem };
export type { LinkTabsProps, LinkTabsItemProps };
