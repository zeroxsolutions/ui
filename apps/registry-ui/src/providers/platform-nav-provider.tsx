'use client';

import { type SiteNav, SiteNavProvider } from '@zeroxsolutions/ui/site/providers/site-nav-provider';
import type { ReactNode } from 'react';

import { homeRoute } from '@zeroxsolutions/ui-docs-web/routes';

import { webNavItems } from '@/lib/platform-nav';

const PLATFORM_NAV: SiteNav = {
  home: () => homeRoute.build(),
  items: webNavItems,
};

/** Hands the site's header and footer this app's paths. */
function PlatformNavProvider({ children }: { children: ReactNode }): ReactNode {
  return <SiteNavProvider nav={PLATFORM_NAV}>{children}</SiteNavProvider>;
}

export { PlatformNavProvider };
