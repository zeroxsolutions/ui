import type { StructuredData } from 'fumadocs-core/mdx-plugins';
import type { AdvancedIndex } from 'fumadocs-core/search/server';

import { withItemSummary } from '@zeroxsolutions/native-ui-docs-web/lib/native-search-text';

import { canonicalNativeComponentsSource, nativeDocsSource } from '@/lib/native-source';

interface IndexedPage {
  url: string;
  data: { title?: string; description?: string; structuredData: () => Promise<StructuredData> };
}

/** A page's entry: the header's search finds only the pages tagged with the platform it is on. `item` is the item it documents. */
async function pageIndex(page: IndexedPage, item?: string): Promise<AdvancedIndex> {
  return {
    id: page.url,
    url: page.url,
    title: page.data.title ?? page.url,
    description: page.data.description,
    structuredData: withItemSummary(await page.data.structuredData(), item),
    tag: 'native',
  };
}

/**
 * Every native page search finds. A native component is listed once, at its canonical URL; the search on
 * another engine's page moves the result to that engine.
 */
export async function searchIndexes(): Promise<AdvancedIndex[]> {
  return Promise.all([
    ...nativeDocsSource.getPages().map((page) => pageIndex(page)),
    ...canonicalNativeComponentsSource.getPages().map((page) => pageIndex(page, page.slugs[0])),
  ]);
}
