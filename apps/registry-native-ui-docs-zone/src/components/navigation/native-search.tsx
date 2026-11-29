'use client';

import type { ComponentProps, ReactNode } from 'react';

import { SiteSearch } from '@zeroxsolutions/ui/site/components/navigation/site-search';

import { searchDocs } from '@/lib/search-docs';

/** The header's search of the native docs. */
function NativeSearch(props: Omit<ComponentProps<typeof SiteSearch>, 'onSearch'>): ReactNode {
  return <SiteSearch data-slot="native-search" onSearch={searchDocs} {...props} />;
}

export { NativeSearch };
