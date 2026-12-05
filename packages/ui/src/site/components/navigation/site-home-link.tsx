'use client';

import type { ComponentProps, ReactNode } from 'react';

import { SplitHeaderBrand } from '../../../../registry/bases/base-ui/components/layout/split-header';
import { useSiteNav } from '../../providers/site-nav-provider';

/** The header's link to the site's home page. */
function SiteHomeLink(props: Omit<ComponentProps<typeof SplitHeaderBrand>, 'href'>): ReactNode {
  return <SplitHeaderBrand data-slot="site-home-link" href={useSiteNav().home()} {...props} />;
}

export { SiteHomeLink };
