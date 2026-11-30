'use client';

import type { ComponentProps, ReactNode } from 'react';

import { SplitHeaderBrand } from '../../../../registry/bases/base-ui/components/layout/split-header';
import { useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { useSiteNav } from '../../providers/site-nav-provider';

/** The header's link to the home page of the platform the page is on: `/` from a web page, `/native` from a native one. */
function SiteHomeLink(props: Omit<ComponentProps<typeof SplitHeaderBrand>, 'href'>): ReactNode {
  const pathname = useHost().usePathname();
  const nav = useSiteNav();
  return <SplitHeaderBrand data-slot="site-home-link" href={nav.home(nav.locate(pathname).platform)} {...props} />;
}

export { SiteHomeLink };
