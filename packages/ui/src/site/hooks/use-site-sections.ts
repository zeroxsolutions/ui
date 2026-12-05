'use client';

import { useHost } from '../../../registry/bases/base-ui/lib/host-provider';
import type { DocsPageGroup } from '../lib/docs-pages';
import { currentSiteNavItem } from '../lib/site-nav';
import { useSiteNav } from '../providers/site-nav-provider';

/** A section of the site, as the nav blocks take one. */
interface SiteSection {
  name: string;
  url: string;
}

interface SiteSections {
  sections: SiteSection[];
  /** The url of the section that holds the page; `null` where none does. */
  current: string | null;
}

/** The site's sections, and which one holds the page. Reads the host and a `SiteNavProvider`. */
function useSiteSections(): SiteSections {
  const pathname = useHost().usePathname();
  const items = useSiteNav().items();
  return {
    sections: items.map(({ label, href }) => ({ name: label, url: href })),
    current: currentSiteNavItem(items, pathname)?.href ?? null,
  };
}

/** The pages of `docs`, the docs the app serves, as the nav lists them. */
function useSitePages(docs: DocsPageGroup[]): DocsPageGroup[] {
  return docs;
}

export { useSitePages, useSiteSections };
