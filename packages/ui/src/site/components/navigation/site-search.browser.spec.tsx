import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../test/nova-style.css';
import { TestHost } from '../../../test/test-host';
import type { DocsPageGroup } from '../../lib/docs-pages';
import { type SiteNav, SiteNavProvider } from '../../providers/site-nav-provider';

import { SiteSearch } from './site-search';

const push = vi.fn<(href: string) => void>();

const pages = (engine: string): DocsPageGroup[] => [
  { name: 'Components', pages: [{ name: `Label on ${engine}`, url: `/native/components/${engine}/label` }] },
];

const docs = {
  web: [
    {
      pages: [
        { name: 'Introduction', url: '/docs' },
        { name: 'Status Indicator', url: '/docs/components/status-indicator' },
      ],
    },
  ],
  native: { nativewind: pages('nativewind'), uniwind: pages('uniwind') },
};

const nav: SiteNav = {
  locate: (pathname) =>
    pathname.startsWith('/native') ? { platform: 'native', engine: 'uniwind' } : { platform: 'web' },
  home: () => '/',
  items: () => [{ href: '/blocks', label: 'Blocks', pattern: '/blocks' }],
  counterpart: () => '/',
  withEngine: (href, engine) => href.replace('/nativewind/', `/${engine}/`),
};

type OnSearch = Parameters<typeof SiteSearch>[0]['onSearch'];

async function openSearch(onSearch: OnSearch = () => Promise.resolve([]), pathname = '/docs'): Promise<void> {
  await render(
    <TestHost pathname={pathname} push={push}>
      <SiteNavProvider nav={nav}>
        <SiteSearch docs={docs} onSearch={onSearch} />
      </SiteNavProvider>
    </TestHost>,
  );
  await userEvent.keyboard('{Control>}k{/Control}');
}

const field = () => page.getByRole('combobox');
const option = (name: string | RegExp) => page.getByRole('option', { name });

afterEach(() => {
  push.mockClear();
});

describe('SiteSearch', () => {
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

  it("lists a native page's docs under its engine, and opens a result under it", async () => {
    await openSearch(
      () => Promise.resolve([{ title: 'Give the field its nativeID.', url: '/native/components/nativewind/label#a' }]),
      '/native/components/uniwind/button',
    );

    await expect.element(option('Label on uniwind')).toBeVisible();
    await userEvent.fill(field(), 'nativeID');
    await userEvent.click(option(/nativeID/));

    expect(push).toHaveBeenCalledWith('/native/components/uniwind/label#a');
  });

  it('is one button that keeps its name at either width', async () => {
    await openSearch();
    await userEvent.keyboard('{Control>}k{/Control}');

    await expect
      .poll(() => page.getByRole('button', { name: 'Search documentation', exact: true }).all())
      .toHaveLength(1);
  });
});
