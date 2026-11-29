import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { DocsLayout, DocsLayoutAside, DocsLayoutMain, DocsLayoutSidebar } from './docs-layout';

afterEach(() => page.viewport(414, 896));

const layout = (
  <DocsLayout>
    <DocsLayoutSidebar>Pages</DocsLayoutSidebar>
    <DocsLayoutMain>Page</DocsLayoutMain>
    <DocsLayoutAside>Headings</DocsLayoutAside>
  </DocsLayout>
);

describe('DocsLayout', () => {
  it.each([
    { width: 375, shown: ['Page'], hidden: ['Pages', 'Headings'] },
    { width: 1100, shown: ['Pages', 'Page'], hidden: ['Headings'] },
    { width: 1400, shown: ['Pages', 'Page', 'Headings'], hidden: [] },
  ])('shows $shown at $width', async ({ width, shown, hidden }) => {
    await page.viewport(width, 800);
    await render(layout);

    for (const column of shown) await expect.element(page.getByText(column, { exact: true })).toBeVisible();
    for (const column of hidden) await expect.element(page.getByText(column, { exact: true })).not.toBeVisible();
  });
});
