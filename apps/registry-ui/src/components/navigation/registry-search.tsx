'use client';

import type { ComponentProps, ReactNode } from 'react';

import { SiteSearch } from '@zeroxsolutions/ui/site/components/navigation/site-search';

import { searchDocs } from '@/lib/search-docs';

/** The header's search of the web docs: this app's pages and the editor zone's. */
function RegistrySearch(props: Omit<ComponentProps<typeof SiteSearch>, 'onSearch'>): ReactNode {
  return <SiteSearch data-slot="registry-search" onSearch={searchDocs} {...props} />;
}

export { RegistrySearch };
