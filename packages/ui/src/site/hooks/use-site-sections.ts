'use client';

import { useHost } from '../../../registry/bases/base-ui/lib/host-provider';
import type { DocsPageGroup } from '../lib/docs-pages';
import { currentSiteNavItem } from '../lib/site-nav';
import { useSiteNav } from '../providers/site-nav-provider';
import type { NativeEngine } from '../types/native-engine';
import type { Platform } from '../types/platform';

import { useRememberedEngine } from './use-remembered-choice';

/** The docs an app serves: the web's pages, or the native ones under each engine. A platform another app serves is left out. */
interface SiteDocsPages {
  web?: DocsPageGroup[];
  native?: Record<NativeEngine, DocsPageGroup[]>;
}

/** A section of the site, as the nav blocks take one. */
interface SiteSection {
  name: string;
  url: string;
}

interface SiteSections {
  /** The platform the page is on. */
  platform: Platform;
  /** The engine the page is read under; on a page whose path holds none, the one the reader last read. */
  engine: NativeEngine;
  sections: SiteSection[];
  /** The url of the section that holds the page; `null` where none does. */
  current: string | null;
}

/** The site's sections for the platform and the engine the page is on. Reads the host and a `SiteNavProvider`. */
function useSiteSections(): SiteSections {
  const pathname = useHost().usePathname();
  const nav = useSiteNav();
  const remembered = useRememberedEngine();
  const { platform, engine = remembered } = nav.locate(pathname);
  const items = nav.items(platform, engine);
  return {
    platform,
    engine,
    sections: items.map(({ label, href }) => ({ name: label, url: href })),
    current: currentSiteNavItem(items, pathname)?.href ?? null,
  };
}

/** The pages of `docs` on the platform and under the engine the page is on; none where another app serves them. */
function useSitePages(docs: SiteDocsPages): DocsPageGroup[] {
  const { platform, engine } = useSiteSections();
  return (platform === 'native' ? docs.native?.[engine] : docs.web) ?? [];
}

export { useSitePages, useSiteSections };
export type { SiteDocsPages };
