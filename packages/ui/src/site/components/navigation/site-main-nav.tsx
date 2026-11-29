'use client';

import type { ComponentProps, ReactNode } from 'react';

import { MainNav } from '../../../../registry/bases/base-ui/components/navigation/main-nav';
import { useSiteSections } from '../../hooks/use-site-sections';

/** The sections of the platform the page is on, across the header. Reads the host and a `SiteNavProvider`. */
function SiteMainNav(props: Omit<ComponentProps<typeof MainNav>, 'items' | 'current'>): ReactNode {
  const { sections, current } = useSiteSections();
  return <MainNav data-slot="site-main-nav" items={sections} current={current} {...props} />;
}

export { SiteMainNav };
