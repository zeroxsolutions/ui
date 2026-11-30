import type { SearchDialogFound } from '@zeroxsolutions/ui/registry/bases/base-ui/components/navigation/search-dialog';
import { searchIndex } from '@zeroxsolutions/ui/site/lib/search-index';
import { searchIndexes } from '@zeroxsolutions/ui/site/lib/search-indexes';

import { editorSearchRoute } from '@/routes/editor-paths';

// One client per index for the page's lifetime: each fetches its index once, at the first search.
const indexes = [
  searchIndex({ from: '/api/search', tag: 'web' }),
  searchIndex({ from: editorSearchRoute.build(), tag: 'web' }),
];

/** The headings and text of the web docs that match `query`, this app's before the editor zone's. */
function searchDocs(query: string): Promise<SearchDialogFound> {
  return searchIndexes(indexes, query);
}

export { searchDocs };
