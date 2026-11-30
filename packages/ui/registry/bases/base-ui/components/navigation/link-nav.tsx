'use client';

import type { ComponentProps, ReactNode } from 'react';

import { currentSection } from '@/registry/bases/base-ui/lib/current-page';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { buttonVariants } from '@/registry/bases/base-ui/ui/button';

/** A section of the site. */
interface LinkNavSection {
  name: string;
  url: string;
}

const [LinkNavProvider, useLinkNav] = createFamilyContext<{ current: string | undefined }>('LinkNav');

interface LinkNavProps extends ComponentProps<'nav'> {
  /** The site's sections. The deepest that holds the page is the current one, and `/` holds the home page alone. */
  items: readonly LinkNavSection[];
  /** The url of the section marked current, or `null` to mark none, where a path does not say which holds the page. */
  current?: string | null;
}

/**
 * The site's sections in a row of links, a `nav` named `Main` unless `aria-label` names it. Given no children it
 * draws an item per section, and nothing for a site with none.
 */
function LinkNav({ items, current, className, children, ...props }: LinkNavProps): ReactNode {
  const holding = currentSection(
    items.map((item) => item.url),
    useHost().usePathname(),
  );
  if (items.length === 0 && children === undefined) return null;
  return (
    <LinkNavProvider value={{ current: current === undefined ? holding : (current ?? undefined) }}>
      <nav data-slot="link-nav" aria-label="Main" className={cn('flex items-center', className)} {...props}>
        {children ??
          items.map((item) => (
            <LinkNavItem key={item.url} href={item.url}>
              {item.name}
            </LinkNavItem>
          ))}
      </nav>
    </LinkNavProvider>
  );
}

/** A section's link, the host's own, `aria-current="page"` while the page is in that section. */
function LinkNavItem({ className, ...props }: ComponentProps<Host['Link']>): ReactNode {
  const { Link } = useHost();
  const { current } = useLinkNav('LinkNavItem');
  return (
    <Link
      data-slot="link-nav-item"
      aria-current={current === props.href ? 'page' : undefined}
      className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), className)}
      {...props}
    />
  );
}

export { LinkNav, LinkNavItem };
export type { LinkNavSection, LinkNavProps };
