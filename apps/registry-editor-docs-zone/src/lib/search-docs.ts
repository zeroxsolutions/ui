import { staticClient } from 'fumadocs-core/search/client/orama-static';

import type { DocsSearchResult } from '@zeroxsolutions/ui/registry/bases/base-ui/components/navigation/docs-search';
import { searchIndexes } from '@zeroxsolutions/ui/site/lib/search-indexes';

// One client per index for the page's lifetime: a client fetches its index once, at the first search.
const indexes = [
  staticClient({ from: '/api/search', tag: 'web' }),
  staticClient({ from: '/docs/editor/api/search', tag: 'web' }),
];

/** The headings and text of the web docs that match `query`, the web zone's before the editor's. */
function searchDocs(query: string): Promise<DocsSearchResult[]> {
  return searchIndexes(indexes, query);
}

export { searchDocs };
