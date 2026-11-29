'use client';

import type { ComponentProps, ReactNode } from 'react';

import { currentSection } from '@/registry/bases/base-ui/lib/current-page';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { buttonVariants } from '@/registry/bases/base-ui/ui/button';

/** A section of the site. */
interface MainNavSection {
  name: string;
  url: string;
}

const [MainNavProvider, useMainNav] = createFamilyContext<{ current: string | undefined }>('MainNav');

interface MainNavProps extends ComponentProps<'nav'> {
  /** The site's sections. The deepest that holds the page is the current one, and `/` holds the home page alone. */
  items: readonly MainNavSection[];
  /** The url of the section marked current, or `null` to mark none, where a path does not say which holds the page. */
  current?: string | null;
}

/**
 * The site's sections in a row of links, a `nav` named `Main` unless `aria-label` names it. Given no children it
 * draws an item per section, and nothing for a site with none.
 */
function MainNav({ items, current, className, children, ...props }: MainNavProps): ReactNode {
  const holding = currentSection(
    items.map((item) => item.url),
    useHost().usePathname(),
  );
  if (items.length === 0 && children === undefined) return null;
  return (
    <MainNavProvider value={{ current: current === undefined ? holding : (current ?? undefined) }}>
      <nav data-slot="main-nav" aria-label="Main" className={cn('flex items-center', className)} {...props}>
        {children ??
          items.map((item) => (
            <MainNavItem key={item.url} href={item.url}>
              {item.name}
            </MainNavItem>
          ))}
      </nav>
    </MainNavProvider>
  );
}

/** A section's link, the host's own, `aria-current="page"` while the page is in that section. */
function MainNavItem({ className, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link } = useHost();
  const { current } = useMainNav('MainNavItem');
  return (
    <Link
      data-slot="main-nav-item"
      aria-current={current === props.href ? 'page' : undefined}
      className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), className)}
      {...props}
    />
  );
}

export { MainNav, MainNavItem };
export type { MainNavSection, MainNavProps };
