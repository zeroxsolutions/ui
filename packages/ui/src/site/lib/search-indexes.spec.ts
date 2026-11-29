// @vitest-environment node
import type { SearchClient } from 'fumadocs-core/search/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { searchIndexes } from './search-indexes';

type Found = Awaited<ReturnType<SearchClient['search']>>;

/** An index that answers every query with `found`. */
const index = (...found: Pick<Found[number], 'type' | 'content' | 'url'>[]): SearchClient => ({
  deps: [],
  search: () => Promise.resolve(found.map((item) => ({ ...item, id: `${item.type} ${item.url}` }))),
});

const broken: SearchClient = { deps: [], search: () => Promise.reject(new Error('500')) };

const text = (content: string, url: string) => ({ type: 'text' as const, content, url });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('searchIndexes', () => {
  it("shows a text without the Markdown ticks the index keeps, the query's words in bold", async () => {
    const [result] = await searchIndexes([index(text('It sets `data-slot` on its <mark>root</mark>.', '/a'))], 'root');

    expect(renderToStaticMarkup(result?.title)).toBe('It sets data-slot on its <strong>root</strong>.');
  });

  it('leaves out a page, a text of one word and a text already listed', async () => {
    const found = index(
      { type: 'page', content: 'Label', url: '/label' },
      { type: 'heading', content: 'Usage', url: '/label#usage' },
      text('Label', '/label#one'),
      text('The label names it.', '/label#two'),
      text('The label names it.', '/label#three'),
    );

    expect((await searchIndexes([found], 'label')).map(({ url }) => url)).toEqual(['/label#usage', '/label#two']);
  });

  it('lists what every index finds in their order, and a place two of them hold once, from the first', async () => {
    const results = await searchIndexes(
      [
        index(text('A dot and a label.', '/dot')),
        index(text('Its dot has a slot.', '/dot'), text('A dot in a bar.', '/bar')),
      ],
      'dot',
    );

    expect(results.map(({ title, url }) => [renderToStaticMarkup(title), url])).toEqual([
      ['A dot and a label.', '/dot'],
      ['A dot in a bar.', '/bar'],
    ]);
  });

  it('reports an index that fails, and lists what the others find', async () => {
    const reportError = vi.fn<(error: unknown) => void>();
    vi.stubGlobal('reportError', reportError);

    const results = await searchIndexes([broken, index(text('A dot and a label.', '/dot'))], 'dot');

    expect(results.map(({ url }) => url)).toEqual(['/dot']);
    expect(reportError).toHaveBeenCalledWith(new Error('500'));
  });

  it('fails where every index fails', async () => {
    await expect(searchIndexes([broken, broken], 'dot')).rejects.toThrow('500');
  });
});
