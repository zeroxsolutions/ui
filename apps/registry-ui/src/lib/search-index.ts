import type { StructuredData } from 'fumadocs-core/mdx-plugins';
import type { AdvancedIndex } from 'fumadocs-core/search/server';

import { source } from '@/lib/source';

interface IndexedPage {
  url: string;
  data: { title?: string; description?: string; structuredData: () => Promise<StructuredData> };
}

async function pageIndex(page: IndexedPage): Promise<AdvancedIndex> {
  return {
    id: page.url,
    url: page.url,
    title: page.data.title ?? page.url,
    description: page.data.description,
    structuredData: await page.data.structuredData(),
  };
}

/** Every page of this app that search finds, each with the text of both its React and React Native tabs. */
export async function searchIndexes(): Promise<AdvancedIndex[]> {
  return Promise.all(source.getPages().map(pageIndex));
}
