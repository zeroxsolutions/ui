import { createSearchAPI } from 'fumadocs-core/search/server';
import { http } from 'msw';
import { setupWorker } from 'msw/browser';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { searchIndex } from './search-index';

const { staticGET } = createSearchAPI('advanced', {
  indexes: [
    {
      id: '/docs/label',
      title: 'Label',
      url: '/docs/label',
      structuredData: { headings: [], contents: [{ heading: undefined, content: 'The label of a field.' }] },
    },
  ],
});

const worker = setupWorker();

beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

describe('searchIndex', () => {
  it('finds the pages of the index, fetching it once', async () => {
    const fetched = vi.fn<() => void>();
    worker.use(
      http.get('*/once/search', () => {
        fetched();
        return staticGET();
      }),
    );
    const index = searchIndex({ from: '/once/search' });

    expect(new Set((await index.search('label')).map(({ url }) => url))).toEqual(new Set(['/docs/label']));
    await index.search('field');

    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it.each([
    { how: 'refuses it', failed: () => new Response(null, { status: 500 }) },
    { how: 'drops it', failed: () => Response.error() },
    { how: 'answers what is no index', failed: () => new Response('<!doctype html>') },
  ])('fails where the server $how, and fetches again for the next query', async ({ how, failed }) => {
    const from = `/${how.replaceAll(' ', '-')}/search`;
    let down = true;
    worker.use(http.get(`*${from}`, () => (down ? failed() : staticGET())));
    const index = searchIndex({ from });

    await expect(index.search('label')).rejects.toThrow();
    await expect(index.search('label')).rejects.toThrow();
    down = false;

    expect(await index.search('label')).not.toEqual([]);
  });

  it('keeps the index it fetched after one that failed', async () => {
    const answers = [new Response(null, { status: 500 })];
    const fetched = vi.fn<() => void>();
    worker.use(
      http.get('*/kept/search', () => {
        fetched();
        return answers.pop() ?? staticGET();
      }),
    );
    const index = searchIndex({ from: '/kept/search' });

    await expect(index.search('label')).rejects.toThrow();
    await index.search('label');
    await index.search('field');

    expect(fetched).toHaveBeenCalledTimes(2);
  });
});
