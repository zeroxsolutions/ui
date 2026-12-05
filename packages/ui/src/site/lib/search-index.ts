import type { SearchClient } from 'fumadocs-core/search/client';
import { staticClient } from 'fumadocs-core/search/client/orama-static';

interface SearchIndexOptions {
  /** Where the app exports the index. */
  from: string;
  /** The tag whose pages alone are searched; omitted, every page the index holds is. */
  tag?: string;
}

/** Searches the index at `from`, fetched at the first query and again at the one after a fetch that failed. */
function searchIndex({ from, tag }: SearchIndexOptions): SearchClient {
  let failures = 0;
  let client = staticClient({ from, tag });
  return {
    deps: client.deps,
    search: async (query) => {
      try {
        return await client.search(query);
      } catch (error) {
        failures += 1;
        // `staticClient` keeps each fetch by its address, a failed one for the page's life. A fragment is another
        // address to it and no part of the request.
        client = staticClient({ from: `${from}#${failures}`, tag });
        throw error;
      }
    },
  };
}

export { searchIndex };
