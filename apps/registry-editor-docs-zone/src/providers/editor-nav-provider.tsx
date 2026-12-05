'use client';

import { type SiteNav, SiteNavProvider } from '@zeroxsolutions/ui/site/providers/site-nav-provider';
import type { ReactNode } from 'react';

import { zoneHome, zoneNavItems } from '@/lib/editor-nav';

const EDITOR_NAV: SiteNav = {
  home: zoneHome,
  items: zoneNavItems,
};

/** Hands the site's header and footer the paths registry-ui serves beside this zone. */
function EditorNavProvider({ children }: { children: ReactNode }): ReactNode {
  return <SiteNavProvider nav={EDITOR_NAV}>{children}</SiteNavProvider>;
}

export { EditorNavProvider };
