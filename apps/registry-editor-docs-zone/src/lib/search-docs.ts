import type { SearchDialogFound } from '@zeroxsolutions/ui/registry/bases/base-ui/components/navigation/search-dialog';
import { searchIndex } from '@zeroxsolutions/ui/site/lib/search-index';
import { searchIndexes } from '@zeroxsolutions/ui/site/lib/search-indexes';

// One client per index for the page's lifetime: each fetches its index once, at the first search.
const indexes = [
  searchIndex({ from: '/api/search', tag: 'web' }),
  searchIndex({ from: '/docs/editor/api/search', tag: 'web' }),
];

/** The headings and text of the web docs that match `query`, the web zone's before the editor's. */
function searchDocs(query: string): Promise<SearchDialogFound> {
  return searchIndexes(indexes, query);
}

export { searchDocs };
