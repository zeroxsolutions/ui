import { expect, test } from './test/fixtures';
import { nativeOnlyPages } from './test/native-only-pages';

test('/llms.txt indexes the pages and /docs/<slug>.md answers with one page as Markdown', async ({ request }) => {
  const index = await request.get('/llms.txt');
  expect(index.status()).toBe(200);
  expect(await index.text()).toContain('[Status Indicator](/docs/components/base/status-indicator)');

  const page = await request.get('/docs/components/base/status-indicator.md');
  expect(page.status()).toBe(200);
  expect(page.headers()['content-type']).toContain('text/markdown');
  const text = await page.text();
  expect(text).toContain('# Status Indicator (/docs/components/base/status-indicator)');
  expect(text).toContain('The dot is hidden from assistive technology, so the text beside it carries the status');

  const list = await (await request.get('/docs/components/base.md')).text();
  expect(list).toContain('### Pager\n\n- [Text Pager](/docs/components/base/text-pager): ');
  expect(list).not.toContain('<ComponentsList');
});

test("/llms.txt links the editor zone's index and no native docs, and neither file holds an editor page", async ({
  request,
}) => {
  const index = await (await request.get('/llms.txt')).text();
  expect(index).not.toContain('(/native');
  expect(index).not.toContain('Native docs');
  expect(index).toContain('# Editor docs');
  expect(index).toContain('(/docs/editor/llms.txt)');
  expect(index).not.toContain('(/docs/editor/document-editor)');

  const full = await (await request.get('/llms-full.txt')).text();
  expect(full).toContain('# Status Indicator (/docs/components/base/status-indicator)');
  expect(full).not.toContain('(/native/');
  // The components list links the editor zone's pages, whose own titles the file does not hold.
  expect(full).not.toMatch(/^# .*\(\/docs\/editor/m);
});

test('/llms.txt lists every native-only page, and each answers as Markdown', async ({ request }) => {
  const index = await (await request.get('/llms.txt')).text();
  for (const { name, title } of await nativeOnlyPages(request)) {
    const path = `/docs/components/base/${name}`;
    expect(index).toContain(`[${title}](${path})`);
    const page = await request.get(`${path}.md`);
    expect(page.status(), `${path}.md`).toBe(200);
    expect(await page.text()).toContain(`# ${title} (${path})`);
  }
});
