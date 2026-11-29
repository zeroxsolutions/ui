import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { CommandGroup } from '@/registry/bases/base-ui/ui/command';

import { TestHost } from '../../../../../src/test/test-host';

import {
  DocsSearch,
  DocsSearchContent,
  DocsSearchItem,
  DocsSearchResults,
  DocsSearchTrigger,
  type DocsSearchProps,
  type DocsSearchResult,
} from './docs-search';

const push = vi.fn<(href: string) => void>();

const PAGES: DocsSearchResult[] = [
  { title: 'Install the client', url: '/guide/install', excerpt: 'Add the package to an app.' },
  { title: 'Install the server', url: '/guide/server' },
];

const onSearch = vi.fn<DocsSearchProps['onSearch']>();

function search(props: Partial<DocsSearchProps> = {}) {
  return render(
    <TestHost push={push}>
      <label>
        Other field <input />
      </label>
      <DocsSearch onSearch={onSearch} {...props} />
    </TestHost>,
  );
}

const field = () => page.getByRole('combobox', { name: 'Search documentation' });
const option = (name: string) => page.getByRole('option', { name });
const toggle = () => userEvent.keyboard('{Control>}k{/Control}');

beforeEach(() => {
  onSearch.mockImplementation(async (query) => PAGES.filter(({ title }) => title.includes(query)));
});
afterEach(() => {
  push.mockReset();
  onSearch.mockReset();
});

describe('DocsSearch', () => {
  it('asks the host for what is typed, trimmed, and opens a picked result through its router', async () => {
    await search();

    await toggle();
    await userEvent.fill(field(), ' client ');
    await userEvent.click(option('Install the client'));

    expect(onSearch.mock.calls).toEqual([['client']]);
    expect(push.mock.calls).toEqual([['/guide/install']]);
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens a result picked from the keyboard', async () => {
    await search();

    await toggle();
    await userEvent.fill(field(), 'Install');
    await expect.element(option('Install the client')).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    await expect.poll(() => push.mock.calls.length).toBe(1);
    expect(push.mock.calls[0]?.[0]).toMatch(/^\/guide\/(install|server)$/);
  });

  it('opens on / outside a field, and leaves / to a field that has focus', async () => {
    await search();
    const other = page.getByRole('textbox', { name: 'Other field' });

    await userEvent.click(other);
    await userEvent.keyboard('/');
    await expect.element(other).toHaveValue('/');
    await expect.element(field()).not.toBeInTheDocument();

    await userEvent.click(document.body);
    await userEvent.keyboard('/');
    await expect.element(field()).toBeVisible();
  });

  it('shows what the last query found, whichever answer lands last', async () => {
    let answerSlow: (results: DocsSearchResult[]) => void = () => undefined;
    onSearch.mockImplementation((query) =>
      query === 'slow'
        ? new Promise((resolve) => {
            answerSlow = resolve;
          })
        : Promise.resolve([{ title: 'Fast page', url: '/fast' }]),
    );
    await search();

    await toggle();
    await userEvent.fill(field(), 'slow');
    await expect.poll(() => onSearch.mock.calls).toEqual([['slow']]);
    await userEvent.fill(field(), 'fast');
    await expect.element(option('Fast page')).toBeVisible();
    answerSlow([{ title: 'Slow page', url: '/slow' }]);
    // A search in flight keeps what the last one found, so a stale answer would still be listed under this one.
    onSearch.mockImplementation(() => new Promise(() => undefined));
    await userEvent.fill(field(), 'third');
    await expect.poll(() => onSearch.mock.calls.at(-1)).toEqual(['third']);

    await expect.element(option('Fast page')).toBeVisible();
    await expect.element(option('Slow page')).not.toBeInTheDocument();
  });

  it('says what the search is doing: waiting for a query, finding nothing, or failing', async () => {
    onSearch.mockImplementation((query) =>
      query === 'broken' ? Promise.reject(new Error('offline')) : Promise.resolve([]),
    );
    await search();

    await toggle();
    await expect.element(page.getByText('Type to search.')).toBeVisible();
    await userEvent.fill(field(), 'nothing');
    await expect.element(page.getByText('No results found.')).toBeVisible();
    await userEvent.fill(field(), 'broken');

    await expect.element(page.getByText('The search failed. Try again.')).toBeVisible();
  });

  it('says nothing was found only when nothing was', async () => {
    await search();

    await toggle();
    await userEvent.fill(field(), 'client');

    await expect.element(option('Install the client')).toBeVisible();
    await expect.element(page.getByText('No results found.')).not.toBeInTheDocument();
  });

  it('drops the query as it closes', async () => {
    await search();
    await toggle();
    await userEvent.fill(field(), 'client');
    await expect.element(option('Install the client')).toBeVisible();

    await toggle();
    await expect.element(field()).not.toBeInTheDocument();
    await toggle();

    await expect.element(field()).toHaveValue('');
    await expect.element(option('Install the client')).not.toBeInTheDocument();
  });

  it("draws the host's own arrangement in the host's words, its items filtered by the query", async () => {
    await search({
      messages: { title: 'Rechercher' },
      children: (
        <>
          <DocsSearchTrigger>Chercher</DocsSearchTrigger>
          <DocsSearchContent>
            <CommandGroup heading="Pages">
              <DocsSearchItem href="/guide">Guide</DocsSearchItem>
              <DocsSearchItem href="/client">Client notes</DocsSearchItem>
            </CommandGroup>
            <DocsSearchResults />
          </DocsSearchContent>
        </>
      ),
    });

    await userEvent.click(page.getByRole('button', { name: 'Chercher' }));
    await userEvent.fill(page.getByRole('combobox', { name: 'Rechercher' }), 'client');

    await expect.element(option('Install the client')).toBeVisible();
    await expect.element(option('Guide')).not.toBeInTheDocument();
    await userEvent.click(option('Client notes'));
    expect(push.mock.calls).toEqual([['/client']]);
  });
});

describe('DocsSearchTrigger', () => {
  const trigger = () => page.getByRole('button', { name: 'Search documentation' });
  const userAgent = navigator.userAgent;
  const asOn = (system: string) => cdp().send('Emulation.setUserAgentOverride', { userAgent: system });

  afterEach(async () => {
    await page.viewport(414, 896);
    await asOn(userAgent);
  });

  function inASlot(width: number) {
    return render(
      <TestHost push={push}>
        <div style={{ width }}>
          <DocsSearch onSearch={onSearch} />
        </div>
      </TestHost>,
    );
  }

  it('is one icon button in a slot too narrow for its words, which opens the search', async () => {
    await inASlot(40);

    await expect.poll(() => trigger().all()).toHaveLength(1);
    await expect.element(trigger()).not.toHaveTextContent('Ctrl');
    await userEvent.click(trigger());

    await expect.element(field()).toBeVisible();
  });

  it('is one button with the shortcut in a wider slot, which opens the search', async () => {
    await asOn('Mozilla/5.0 (Windows NT 10.0; Win64; x64)');
    await inASlot(240);

    await expect.poll(() => trigger().all()).toHaveLength(1);
    await expect.element(trigger()).toHaveTextContent('Ctrl');
    await userEvent.click(trigger());

    await expect.element(field()).toBeVisible();
  });

  it('hydrates with the key the server drew, then names the key of a Mac', async () => {
    await asOn('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');
    const onRecoverableError = vi.fn();
    const site = (
      <TestHost>
        <div style={{ width: 240 }}>
          <DocsSearch onSearch={onSearch} />
        </div>
      </TestHost>
    );
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(site);
    expect(container.textContent).toContain('Ctrl');

    const root = hydrateRoot(container, site, { onRecoverableError });

    await expect.element(trigger()).toHaveTextContent('⌘');
    expect(onRecoverableError).not.toHaveBeenCalled();
    root.unmount();
    container.remove();
  });
});
