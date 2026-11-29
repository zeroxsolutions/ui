'use client';

import { useState, type ReactNode } from 'react';

import { DocsSearch, type DocsSearchResult } from '@/registry/bases/base-ui/components/navigation/docs-search';
import { HostProvider, useHost } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

const DOCS_SEARCH_DEMO_PAGES: DocsSearchResult[] = [
  { title: 'Install', url: '/guide/install', excerpt: 'Add the client to an app with your package manager.' },
  { title: 'Write a record', url: '/guide/records/write', excerpt: 'A record takes a key and a value.' },
  { title: 'Read a record', url: '/guide/records/read', excerpt: 'Reading a key no record has answers null.' },
];

/** Answers from a list in memory; an app asks its search index here. */
async function docsSearchDemoSearchPages(query: string): Promise<DocsSearchResult[]> {
  const term = query.toLowerCase();
  return DOCS_SEARCH_DEMO_PAGES.filter(({ title, excerpt }) => `${title} ${excerpt}`.toLowerCase().includes(term));
}

/** The address the picked result opened, which the demo's own host holds. */
function DocsSearchDemoAddress(): ReactNode {
  return <p className="text-muted-foreground text-sm">At {useHost().usePathname()}</p>;
}

/** A guide's search over three pages. Try "record". */
function DocsSearchDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide' }));
  return (
    <HostProvider host={host}>
      <div className="flex w-64 max-w-full flex-col gap-2">
        <DocsSearch onSearch={docsSearchDemoSearchPages} />
        <DocsSearchDemoAddress />
      </div>
    </HostProvider>
  );
}

export { DocsSearchDemo };
