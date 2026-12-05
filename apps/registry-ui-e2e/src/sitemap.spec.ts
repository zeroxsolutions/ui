import { expect, test } from './test/fixtures';
import { nativeOnlyPages } from './test/native-only-pages';

const HOST = 'https://ui.zeroxsolutions.com';

test("/sitemap.xml is an index naming the docs' sitemap and the editor zone's alone", async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);

  const index = await response.text();
  expect(index).toContain('<sitemapindex');
  expect([...index.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, loc]) => loc)).toEqual([
    `${HOST}/docs-sitemap.xml`,
    `${HOST}/docs/editor/sitemap.xml`,
  ]);
});

test('/docs-sitemap.xml lists the web pages at the registry host, and no native or editor one', async ({ request }) => {
  const response = await request.get('/docs-sitemap.xml');
  expect(response.status()).toBe(200);

  const sitemap = await response.text();
  expect(sitemap).toContain(`<loc>${HOST}/</loc>`);
  expect(sitemap).toContain(`<loc>${HOST}/docs/components/base/status-indicator</loc>`);
  expect(sitemap).toContain(`<loc>${HOST}/docs/components/base/button</loc>`);
  expect(sitemap).toContain(`<loc>${HOST}/blocks/base</loc>`);
  expect(sitemap).not.toContain(`${HOST}/native`);
  expect(sitemap).not.toContain(`${HOST}/docs/editor`);
});

test('/docs-sitemap.xml lists every native-only page', async ({ request }) => {
  const sitemap = await (await request.get('/docs-sitemap.xml')).text();
  for (const { name } of await nativeOnlyPages(request)) {
    expect(sitemap).toContain(`<loc>${HOST}/docs/components/base/${name}</loc>`);
  }
});
