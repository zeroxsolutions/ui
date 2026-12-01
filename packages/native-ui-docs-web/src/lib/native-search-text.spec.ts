// @vitest-environment node
import { createSearchAPI } from 'fumadocs-core/search/server';
import { describe, expect, it } from 'vitest';

import { withItemSummary } from './native-search-text';

const page = { headings: [], contents: [{ heading: undefined, content: 'A table drawn from an instance.' }] };

function search(name: string | undefined) {
  return createSearchAPI('advanced', {
    indexes: [{ id: '/x', url: '/x', title: 'X', structuredData: withItemSummary(page, name), description: undefined }],
  });
}

describe('withItemSummary', () => {
  it("finds an item's page by a word only its line in the components list says", async () => {
    const found = await search('data-table').search('paging');
    expect(found.map(({ url, type }) => ({ url, type }))).toContainEqual({ url: '/x', type: 'text' });
    expect(await search('data-table').search('instance')).not.toEqual([]);
  });

  it('leaves a page that is no item as it is', () => {
    expect(withItemSummary(page, undefined)).toBe(page);
    expect(withItemSummary(page, 'no-such-item')).toBe(page);
  });
});
