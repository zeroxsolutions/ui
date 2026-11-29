import { createSearchAPI } from 'fumadocs-core/search/server';
import { http } from 'msw';
import { setupWorker } from 'msw/browser';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { searchIndex } from './search-index';

const { staticGET } = createSearchAPI('advanced', {
  indexes: ['web', 'native'].map((tag) => ({
    id: `/${tag}/label`,
    title: 'Label',
    url: `/${tag}/label`,
    tag,
    structuredData: { headings: [], contents: [{ heading: undefined, content: `The label of a ${tag} field.` }] },
  })),
});

const worker = setupWorker();

beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

describe('searchIndex', () => {
  it("finds its own tag's pages, fetching the index once", async () => {
    const fetched = vi.fn<() => void>();
    worker.use(
      http.get('*/tagged/search', () => {
        fetched();
        return staticGET();
      }),
    );
    const index = searchIndex({ from: '/tagged/search', tag: 'web' });

    expect(new Set((await index.search('label')).map(({ url }) => url))).toEqual(new Set(['/web/label']));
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
    const index = searchIndex({ from, tag: 'web' });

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
    const index = searchIndex({ from: '/kept/search', tag: 'web' });

    // Two queries of one failed fetch, so each must not start a fetch of its own.
    await Promise.allSettled([index.search('label'), index.search('field')]);
    await index.search('label');
    await index.search('field');

    expect(fetched).toHaveBeenCalledTimes(2);
  });
});
