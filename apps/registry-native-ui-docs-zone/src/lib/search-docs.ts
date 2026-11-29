import { staticClient } from 'fumadocs-core/search/client/orama-static';

import type { DocsSearchResult } from '@zeroxsolutions/ui/registry/bases/base-ui/components/navigation/docs-search';
import { searchIndexes } from '@zeroxsolutions/ui/site/lib/search-indexes';

// One client per index for the page's lifetime: a client fetches its index once, at the first search.
const indexes = [staticClient({ from: '/native/api/search', tag: 'native' })];

/** The headings and text of the native docs that match `query`. */
function searchDocs(query: string): Promise<DocsSearchResult[]> {
  return searchIndexes(indexes, query);
}

export { searchDocs };
