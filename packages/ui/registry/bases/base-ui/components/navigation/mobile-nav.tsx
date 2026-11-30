'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react';

import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { MenuIcon } from '@/registry/bases/base-ui/icons/lucide/menu-icon';
import { currentSection } from '@/registry/bases/base-ui/lib/current-page';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/registry/bases/base-ui/ui/sheet';
import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/registry/bases/base-ui/ui/sidebar';

/** A section of the site. */
interface MobileNavSection {
  name: string;
  url: string;
}

interface MobileNavContextValue {
  items: readonly MobileNavSection[];
  current: string | undefined;
  close: () => void;
}

const [MobileNavProvider, useMobileNav] = createFamilyContext<MobileNavContextValue>('MobileNav');

interface MobileNavProps extends ComponentProps<'div'> {
  /** The site's sections. The deepest that holds the page is the current one, and `/` holds the home page alone. */
  items: readonly MobileNavSection[];
  /** The url of the section marked current, or `null` to mark none, where a path does not say which holds the page. */
  current?: string | null;
}

/**
 * The site's nav for a screen too narrow for a row of links: a button that opens a sheet from the left, which
 * following a link in it closes. Given no children it draws the trigger and a sheet listing the sections; a host that
 * lists more, such as a `GroupedSidebar`, composes the content. It renders in the page's
 * `SidebarProvider`, as every sidebar does. Which widths show it is the host's wrapper's.
 */
function MobileNav({ items, current, children, ...props }: MobileNavProps): ReactNode {
  const [open, setOpen] = useState(false);
  const holding = currentSection(
    items.map((item) => item.url),
    useHost().usePathname(),
  );
  const marked = current === undefined ? holding : (current ?? undefined);
  return (
    <MobileNavProvider value={{ items, current: marked, close: () => setOpen(false) }}>
      <Sheet open={open} onOpenChange={setOpen}>
        <div data-slot="mobile-nav" {...props}>
          {children ?? (
            <>
              <MobileNavTrigger />
              <MobileNavContent>
                <MobileNavHeader>
                  <MobileNavTitle>Menu</MobileNavTitle>
                </MobileNavHeader>
                <MobileNavList />
              </MobileNavContent>
            </>
          )}
        </div>
      </Sheet>
    </MobileNavProvider>
  );
}

/** The button that opens the sheet; `Menu` when it has no children. Its icon plays on hover or focus. */
function MobileNavTrigger({ children = 'Menu', ...props }: ComponentProps<typeof SheetTrigger>): ReactNode {
  const icon = useAnimatedIcon();
  return (
    <SheetTrigger
      data-slot="mobile-nav-trigger"
      render={<Button variant="ghost" />}
      {...mergeProps<typeof SheetTrigger>(icon.handlers, props)}
    >
      <MenuIcon ref={icon.ref} aria-hidden />
      {children}
    </SheetTrigger>
  );
}

/** Whether a click follows the link it lands on in this page: one that opens another tab or window leaves the reader here. */
function followsLink(event: MouseEvent<HTMLElement>): boolean {
  return (
    event.target instanceof Element &&
    event.target.closest('a') !== null &&
    !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
  );
}

/** The sheet, from the left unless `side` says otherwise. Compose a `MobileNavTitle`, which names it, and what it lists. */
function MobileNavContent({ children, ...props }: ComponentProps<typeof SheetContent>): ReactNode {
  const { close } = useMobileNav('MobileNavContent');
  return (
    <SheetContent data-slot="mobile-nav-content" side="left" {...props}>
      <div
        className="flex min-h-0 w-full flex-1 flex-col"
        onClick={(event) => {
          if (followsLink(event)) close();
        }}
      >
        {children}
      </div>
    </SheetContent>
  );
}

/** The sheet's head, around its title. */
function MobileNavHeader(props: ComponentProps<typeof SheetHeader>): ReactNode {
  return <SheetHeader data-slot="mobile-nav-header" {...props} />;
}

/** The sheet's name. */
function MobileNavTitle(props: ComponentProps<typeof SheetTitle>): ReactNode {
  return <SheetTitle data-slot="mobile-nav-title" {...props} />;
}

/** The site's sections, a `nav` named `Main` unless `aria-label` names it. Given no children it draws an item per section, and nothing for a site with none. */
function MobileNavList({ children, className, ...props }: ComponentProps<'nav'>): ReactNode {
  const { items } = useMobileNav('MobileNavList');
  if (items.length === 0 && children === undefined) return null;
  return (
    <nav data-slot="mobile-nav-list" aria-label="Main" className={cn('w-full', className)} {...props}>
      <SidebarGroup>
        <SidebarMenu>
          {children ??
            items.map((item) => (
              <MobileNavItem key={item.url} href={item.url}>
                {item.name}
              </MobileNavItem>
            ))}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  );
}

/** A section's link, the host's own, `aria-current="page"` while the page is in that section. */
function MobileNavItem({ className, children, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link } = useHost();
  const active = useMobileNav('MobileNavItem').current === props.href;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={active}
        className={className}
        render={<Link data-slot="mobile-nav-item" aria-current={active ? 'page' : undefined} {...props} />}
      >
        {/* The recipe cuts the text of its last span; a host's own elements stay as they are composed. */}
        {typeof children === 'string' ? <span>{children}</span> : children}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export { MobileNav, MobileNavTrigger, MobileNavContent, MobileNavHeader, MobileNavTitle, MobileNavList, MobileNavItem };
export type { MobileNavSection, MobileNavProps };
