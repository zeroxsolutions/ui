import type { DocsSearchFound } from '@zeroxsolutions/ui/registry/bases/base-ui/components/navigation/docs-search';
import { searchIndex } from '@zeroxsolutions/ui/site/lib/search-index';
import { searchIndexes } from '@zeroxsolutions/ui/site/lib/search-indexes';

// One client per index for the page's lifetime: each fetches its index once, at the first search.
const indexes = [searchIndex({ from: '/native/api/search', tag: 'native' })];

/** The headings and text of the native docs that match `query`. */
function searchDocs(query: string): Promise<DocsSearchFound> {
  return searchIndexes(indexes, query);
}

export { searchDocs };
