'use client';

import type { ComponentProps, ReactNode } from 'react';

import { SiteSearch } from '@zeroxsolutions/ui/site/components/navigation/site-search';

import { searchDocs } from '@/lib/search-docs';

/** The header's search of the web docs: the editor's pages and the web zone's. */
function EditorSearch(props: Omit<ComponentProps<typeof SiteSearch>, 'onSearch'>): ReactNode {
  return <SiteSearch data-slot="editor-search" onSearch={searchDocs} {...props} />;
}

export { EditorSearch };
