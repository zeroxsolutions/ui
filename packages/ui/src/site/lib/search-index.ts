import type { SearchClient } from 'fumadocs-core/search/client';
import { staticClient } from 'fumadocs-core/search/client/orama-static';

interface SearchIndexOptions {
  /** Where the app exports the index. */
  from: string;
}

/** Searches the index at `from`, fetched at the first query and again at the one after a fetch that failed. */
function searchIndex({ from }: SearchIndexOptions): SearchClient {
  let failures = 0;
  let client = staticClient({ from });
  return {
    deps: client.deps,
    search: async (query) => {
      try {
        return await client.search(query);
      } catch (error) {
        failures += 1;
        // `staticClient` keeps each fetch by its address, a failed one for the page's life. A fragment is another
        // address to it and no part of the request.
        client = staticClient({ from: `${from}#${failures}` });
        throw error;
      }
    },
  };
}

export { searchIndex };
