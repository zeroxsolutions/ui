'use client';

import { createContext, type ReactNode, useContext } from 'react';

import type { SiteNavItem } from '../types/site-nav-item';

/**
 * What the site's header and footer need to know about the app's paths. They read it here because the
 * paths are the app's, and a server component cannot hand a client one a function as a prop.
 */
interface SiteNav {
  /** Where the home link points. */
  home(): string;
  /** The header's sections. */
  items(): SiteNavItem[];
}

const SiteNavContext = createContext<SiteNav | null>(null);

/** Hands `nav` to every `useSiteNav` call under `children`. */
function SiteNavProvider({ nav, children }: { nav: SiteNav; children: ReactNode }): ReactNode {
  return <SiteNavContext.Provider value={nav}>{children}</SiteNavContext.Provider>;
}

/** Returns the nearest `SiteNavProvider`'s nav; throws `useSiteNav needs a SiteNavProvider` outside one. */
function useSiteNav(): SiteNav {
  const nav = useContext(SiteNavContext);
  if (nav === null) {
    throw new Error('useSiteNav needs a SiteNavProvider');
  }
  return nav;
}

export { SiteNavProvider, useSiteNav };
export type { SiteNav };
