'use client';

import { useState, type ReactNode } from 'react';

import { SearchDialog, type SearchDialogResult } from '@/registry/bases/base-ui/components/navigation/search-dialog';
import { HostProvider, useHost } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

const SEARCH_DIALOG_DEMO_PAGES: SearchDialogResult[] = [
  { title: 'Install', url: '/guide/install', excerpt: 'Add the client to an app with your package manager.' },
  { title: 'Write a record', url: '/guide/records/write', excerpt: 'A record takes a key and a value.' },
  { title: 'Read a record', url: '/guide/records/read', excerpt: 'Reading a key no record has answers null.' },
];

/** Answers from a list in memory; an app asks its search index here. */
async function searchDialogDemoSearchPages(query: string): Promise<SearchDialogResult[]> {
  const term = query.toLowerCase();
  return SEARCH_DIALOG_DEMO_PAGES.filter(({ title, excerpt }) => `${title} ${excerpt}`.toLowerCase().includes(term));
}

/** The address the picked result opened, which the demo's own host holds. */
function SearchDialogDemoAddress(): ReactNode {
  return <p className="text-muted-foreground text-sm">At {useHost().usePathname()}</p>;
}

/** A guide's search over three pages. Try "record". */
function SearchDialogDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide' }));
  return (
    <HostProvider host={host}>
      <div className="flex w-64 max-w-full flex-col gap-2">
        <SearchDialog onSearch={searchDialogDemoSearchPages} />
        <SearchDialogDemoAddress />
      </div>
    </HostProvider>
  );
}

export { SearchDialogDemo };
