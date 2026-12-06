'use client';

import { type SiteNav, SiteNavProvider } from '@zeroxsolutions/ui/site/providers/site-nav-provider';
import type { ReactNode } from 'react';

import { homeRoute } from '@zeroxsolutions/ui-docs-web/routes';

import { registryNavItems } from '@/lib/registry-nav';

const REGISTRY_NAV: SiteNav = {
  home: () => homeRoute.build(),
  items: registryNavItems,
};

/** Hands the site's header and footer this app's paths. */
function RegistryNavProvider({ children }: { children: ReactNode }): ReactNode {
  return <SiteNavProvider nav={REGISTRY_NAV}>{children}</SiteNavProvider>;
}

export { RegistryNavProvider };
