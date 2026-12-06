'use client';

import type { ComponentProps, ReactNode } from 'react';

import { LinkNav } from '../../../../registry/bases/base-ui/components/navigation/link-nav';
import { useSiteSections } from '../../hooks/use-site-sections';

/** The sections of the platform the page is on, across the header. Reads the host and a `SiteNavProvider`. */
function SiteLinkNav(props: Omit<ComponentProps<typeof LinkNav>, 'items' | 'current'>): ReactNode {
  const { sections, current } = useSiteSections();
  return <LinkNav data-slot="site-link-nav" items={sections} current={current} {...props} />;
}

export { SiteLinkNav };
