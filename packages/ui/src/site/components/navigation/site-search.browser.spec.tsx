import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../test/nova-style.css';
import { TestHost } from '../../../test/test-host';
import type { DocsPageGroup } from '../../lib/docs-pages';
import { type SiteNav, SiteNavProvider } from '../../providers/site-nav-provider';

import { SiteSearch } from './site-search';

const docs: DocsPageGroup[] = [
  {
    pages: [
      { name: 'Introduction', url: '/docs' },
      { name: 'Status Indicator', url: '/docs/components/status-indicator' },
    ],
  },
];

const nav: SiteNav = {
  home: () => '/',
  items: () => [{ href: '/blocks', label: 'Blocks', pattern: '/blocks' }],
};

type OnSearch = Parameters<typeof SiteSearch>[0]['onSearch'];

async function openSearch(onSearch: OnSearch = () => Promise.resolve([])): Promise<void> {
  await render(
    <TestHost pathname="/docs">
      <SiteNavProvider nav={nav}>
        <SiteSearch docs={docs} onSearch={onSearch} />
      </SiteNavProvider>
    </TestHost>,
  );
  await userEvent.keyboard('{Control>}k{/Control}');
}

const field = () => page.getByRole('combobox');
const option = (name: string | RegExp) => page.getByRole('option', { name });

describe('SiteSearch', () => {
  it('keeps its other words where the app sets one of them', async () => {
    await render(
      <TestHost>
        <SiteNavProvider nav={nav}>
          <SiteSearch docs={docs} onSearch={() => Promise.resolve([])} messages={{ empty: 'Nothing here.' }} />
        </SiteNavProvider>
      </TestHost>,
    );
    await userEvent.keyboard('{Control>}k{/Control}');

    await userEvent.fill(page.getByRole('combobox', { name: 'Search documentation' }), 'zebra');

    await expect.element(page.getByRole('dialog').getByRole('status')).toHaveTextContent('Nothing here.');
  });

  it("lists the site's sections and the docs' pages before a query", async () => {
    await openSearch();

    await expect.element(option('Blocks')).toBeVisible();
    await expect.element(option('Introduction')).toBeVisible();
  });

  it('lists the pages a query names, above what the search finds', async () => {
    await openSearch(() => Promise.resolve([{ title: 'It sets data-slot on its root.', url: '/docs#slot' }]));

    await userEvent.fill(field(), 'status');

    await expect.element(option(/data-slot/)).toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole('option')
          .elements()
          .map((each) => each.textContent),
      )
      .toEqual(['Status Indicator', 'It sets data-slot on its root.']);
  });

  it('keeps what a search answers as incomplete so', async () => {
    await openSearch(() => Promise.resolve({ results: [{ title: 'A slot.', url: '/docs#slot' }], incomplete: true }));

    await userEvent.fill(field(), 'slot');

    await expect.element(option('A slot.')).toBeVisible();
    await expect.element(page.getByText('Some results could not be loaded. Try again.')).toBeVisible();
  });
});

describe('SiteSearch at each width', () => {
  const { innerWidth, innerHeight } = window;

  afterEach(() => page.viewport(innerWidth, innerHeight));

  async function searchAt({ width, slot }: { width: number; slot: number }): Promise<void> {
    await page.viewport(width, 800);
    await render(
      <TestHost>
        <SiteNavProvider nav={nav}>
          <div style={{ width: slot }}>
            <SiteSearch docs={docs} onSearch={() => Promise.resolve([])} />
          </div>
        </SiteNavProvider>
      </TestHost>,
    );
  }

  const trigger = () => page.getByRole('button', { name: 'Search documentation', exact: true });

  it.each([
    { width: 375, slot: 40 },
    { width: 1280, slot: 256 },
  ])('is one button that keeps its name at $width', async (at) => {
    await searchAt(at);

    await expect.poll(() => trigger().all()).toHaveLength(1);
  });

  it.each([
    { width: 768, slot: 192, words: 'Search...', others: 'Search documentation...' },
    { width: 1280, slot: 256, words: 'Search documentation...', others: 'Search...' },
  ])('draws the words $words at $width', async ({ words, others, ...at }) => {
    await searchAt(at);

    await expect.element(trigger().getByText(words, { exact: true })).toBeVisible();
    await expect.element(trigger().getByText(others, { exact: true })).not.toBeVisible();
  });
});
