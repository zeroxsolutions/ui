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
interface NavSheetSection {
  name: string;
  url: string;
}

interface NavSheetContextValue {
  items: readonly NavSheetSection[];
  current: string | undefined;
  close: () => void;
}

const [NavSheetProvider, useNavSheet] = createFamilyContext<NavSheetContextValue>('NavSheet');

interface NavSheetProps extends ComponentProps<'div'> {
  /** The site's sections. The deepest that holds the page is the current one, and `/` holds the home page alone. */
  items: readonly NavSheetSection[];
  /** The url of the section marked current, or `null` to mark none, where a path does not say which holds the page. */
  current?: string | null;
}

/**
 * The site's nav for a screen too narrow for a row of links: a button that opens a sheet from the left, which
 * following a link in it closes. Given no children it draws the trigger and a sheet listing the sections; a host that
 * lists more, such as a `GroupedSidebar`, composes the content. It renders in the page's
 * `SidebarProvider`, as every sidebar does. Which widths show it is the host's wrapper's.
 */
function NavSheet({ items, current, children, ...props }: NavSheetProps): ReactNode {
  const [open, setOpen] = useState(false);
  const holding = currentSection(
    items.map((item) => item.url),
    useHost().usePathname(),
  );
  const marked = current === undefined ? holding : (current ?? undefined);
  return (
    <NavSheetProvider value={{ items, current: marked, close: () => setOpen(false) }}>
      <Sheet open={open} onOpenChange={setOpen}>
        <div data-slot="nav-sheet" {...props}>
          {children ?? (
            <>
              <NavSheetTrigger />
              <NavSheetContent>
                <NavSheetHeader>
                  <NavSheetTitle>Menu</NavSheetTitle>
                </NavSheetHeader>
                <NavSheetList />
              </NavSheetContent>
            </>
          )}
        </div>
      </Sheet>
    </NavSheetProvider>
  );
}

/** The button that opens the sheet; `Menu` when it has no children. Its icon plays on hover or focus. */
function NavSheetTrigger({ children = 'Menu', ...props }: ComponentProps<typeof SheetTrigger>): ReactNode {
  const icon = useAnimatedIcon();
  return (
    <SheetTrigger
      data-slot="nav-sheet-trigger"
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

/** The sheet, from the left unless `side` says otherwise. Compose a `NavSheetTitle`, which names it, and what it lists. */
function NavSheetContent({ children, ...props }: ComponentProps<typeof SheetContent>): ReactNode {
  const { close } = useNavSheet('NavSheetContent');
  return (
    <SheetContent data-slot="nav-sheet-content" side="left" {...props}>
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
function NavSheetHeader(props: ComponentProps<typeof SheetHeader>): ReactNode {
  return <SheetHeader data-slot="nav-sheet-header" {...props} />;
}

/** The sheet's name. */
function NavSheetTitle(props: ComponentProps<typeof SheetTitle>): ReactNode {
  return <SheetTitle data-slot="nav-sheet-title" {...props} />;
}

/** The site's sections, a `nav` named `Main` unless `aria-label` names it. Given no children it draws an item per section, and nothing for a site with none. */
function NavSheetList({ children, className, ...props }: ComponentProps<'nav'>): ReactNode {
  const { items } = useNavSheet('NavSheetList');
  if (items.length === 0 && children === undefined) return null;
  return (
    <nav data-slot="nav-sheet-list" aria-label="Main" className={cn('w-full', className)} {...props}>
      <SidebarGroup>
        <SidebarMenu>
          {children ??
            items.map((item) => (
              <NavSheetItem key={item.url} href={item.url}>
                {item.name}
              </NavSheetItem>
            ))}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  );
}

/** A section's link, the host's own, `aria-current="page"` while the page is in that section. */
function NavSheetItem({ className, children, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link } = useHost();
  const active = useNavSheet('NavSheetItem').current === props.href;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={active}
        className={className}
        render={<Link data-slot="nav-sheet-item" aria-current={active ? 'page' : undefined} {...props} />}
      >
        {/* The recipe cuts the text of its last span; a host's own elements stay as they are composed. */}
        {typeof children === 'string' ? <span>{children}</span> : children}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export { NavSheet, NavSheetTrigger, NavSheetContent, NavSheetHeader, NavSheetTitle, NavSheetList, NavSheetItem };
export type { NavSheetSection, NavSheetProps };
