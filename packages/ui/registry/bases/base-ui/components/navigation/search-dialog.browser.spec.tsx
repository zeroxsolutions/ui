import { Component, type ComponentProps, type ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { CommandGroup } from '@/registry/bases/base-ui/ui/command';

import { outOfReach } from '../../../../../test/reach';
import { TestHost } from '../../../../../src/test/test-host';

import {
  SearchDialog,
  SearchDialogContent,
  SearchDialogGroup,
  SearchDialogItem,
  SearchDialogResults,
  SearchDialogTrigger,
  type SearchDialogProps,
  type SearchDialogResult,
} from './search-dialog';

const push = vi.fn<(href: string) => void>();

const PAGES = [
  { title: 'Install the client', url: '/guide/install', excerpt: 'Add the package to an app.' },
  { title: 'Install the server', url: '/guide/server' },
] satisfies SearchDialogResult[];

const onSearch = vi.fn<SearchDialogProps['onSearch']>();

function search(props: Partial<SearchDialogProps> = {}) {
  return render(
    <TestHost push={push}>
      <label>
        Other field <input />
      </label>
      <SearchDialog onSearch={onSearch} {...props} />
    </TestHost>,
  );
}

const field = () => page.getByRole('combobox', { name: 'Search' });
const option = (name: string) => page.getByRole('option', { name });
/** What the search says it is doing, which a screen reader announces as it changes. */
const status = () => page.getByRole('dialog').getByRole('status');
const toggle = () => userEvent.keyboard('{Control>}k{/Control}');

beforeEach(() => {
  onSearch.mockImplementation(async (query) => PAGES.filter(({ title }) => title.includes(query)));
});
afterEach(() => {
  vi.restoreAllMocks();
  push.mockReset();
  onSearch.mockReset();
});

describe('SearchDialog', () => {
  it('asks the host for what is typed, trimmed, and opens a picked result through its router', async () => {
    await search();

    await toggle();
    await userEvent.fill(field(), ' client ');
    await userEvent.click(option('Install the client'));

    expect(onSearch.mock.calls).toEqual([['client']]);
    expect(push.mock.calls).toEqual([['/guide/install']]);
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it("draws a title's own elements, such as the words the query matched", async () => {
    onSearch.mockResolvedValue([
      {
        title: (
          <>
            Install the <strong>client</strong>
          </>
        ),
        url: '/guide/install',
      },
    ]);
    await search();

    await toggle();
    await userEvent.fill(field(), 'client');

    await expect.element(option('Install the client').getByRole('strong')).toHaveTextContent('client');
  });

  it('opens the first result on Enter, with no arrow pressed', async () => {
    await search();

    await toggle();
    await userEvent.fill(field(), 'Install');
    await expect.element(option('Install the client')).toBeVisible();
    await userEvent.keyboard('{Enter}');

    await expect.poll(() => push.mock.calls).toEqual([['/guide/install']]);
  });

  it('opens the first result of the query typed last, after another had results of its own', async () => {
    await search();
    await toggle();
    await userEvent.fill(field(), 'client');
    await expect.element(option('Install the client')).toBeVisible();

    await userEvent.fill(field(), 'server');
    await expect.element(option('Install the server')).toBeVisible();
    await userEvent.keyboard('{Enter}');

    await expect.poll(() => push.mock.calls).toEqual([['/guide/server']]);
  });

  it("lists what the host answered in the host's order, whatever the query matches", async () => {
    onSearch.mockResolvedValue([
      { title: 'Buckets', url: '/guide/buckets' },
      { title: 'Storage', url: '/guide/storage' },
    ]);
    await search();

    await toggle();
    await userEvent.fill(field(), 'storage');
    await expect.element(option('Storage')).toBeVisible();

    expect(
      page
        .getByRole('option')
        .elements()
        .map((element) => element.textContent),
    ).toEqual(['Buckets', 'Storage']);
  });

  describe("with a host's own items beside the results", () => {
    const listed = () =>
      page
        .getByRole('option')
        .elements()
        .map((element) => element.textContent);
    const hosts = <SearchDialogItem href="/client">Client notes</SearchDialogItem>;
    const before = (
      <SearchDialogContent>
        {hosts}
        <SearchDialogResults />
      </SearchDialogContent>
    );
    const after = (
      <SearchDialogContent>
        <SearchDialogResults />
        <CommandGroup heading="Notes">{hosts}</CommandGroup>
      </SearchDialogContent>
    );

    it.each([
      { where: 'before', children: before, order: ['Client notes', 'Install the client'], first: '/client' },
      { where: 'after', children: after, order: ['Install the client', 'Client notes'], first: '/guide/install' },
    ])('keeps those composed $where them there, and opens the first on Enter', async ({ children, order, first }) => {
      onSearch.mockResolvedValue([{ title: 'Install the client', url: '/guide/install' }]);
      await search({ children });
      await toggle();
      await userEvent.fill(field(), 'client');
      await expect.element(option('Client notes')).toBeVisible();
      await expect.element(option('Install the client')).toBeVisible();
      await expect.element(status()).toHaveTextContent('2 results');

      expect(listed()).toEqual(order);
      await userEvent.keyboard('{Enter}');
      await expect.poll(() => push.mock.calls).toEqual([[first]]);
    });

    const notes = (props: ComponentProps<typeof SearchDialogContent> = {}): ReactNode => (
      <SearchDialogContent {...props}>
        <SearchDialogGroup heading="Notes">
          <SearchDialogItem href="/client">
            <span>Client</span> notes
          </SearchDialogItem>
          <SearchDialogItem href="/logo" value="badge" keywords={['brand']}>
            <svg aria-label="Mark" />
          </SearchDialogItem>
        </SearchDialogGroup>
      </SearchDialogContent>
    );

    it.each([
      { query: 'client', names: ['Client notes'] },
      { query: 'badge', names: ['Mark'] },
      { query: 'brand', names: ['Mark'] },
    ])('lists for "$query" what its words, its value or its keywords match', async ({ query, names }) => {
      await search({ children: notes() });
      await toggle();
      await expect.poll(() => page.getByRole('option').all()).toHaveLength(2);

      await userEvent.fill(field(), query);

      await expect.poll(() => page.getByRole('option').all()).toHaveLength(names.length);
      for (const name of names) await expect.element(option(name)).toBeVisible();
    });

    it('hides a group the query matches nothing of', async () => {
      await search({ children: notes() });
      await toggle();
      await expect.element(page.getByText('Notes', { exact: true })).toBeVisible();

      await userEvent.fill(field(), 'zebra');

      await expect.element(page.getByText('Notes', { exact: true })).not.toBeVisible();
      await expect.element(status()).toHaveTextContent('No results found.');
    });

    it("filters by the host's own filter, or by none where it turns filtering off", async () => {
      const filter = (value: string): number => (value === 'badge' ? 1 : 0);
      const { rerender } = await search({ children: notes({ filter }) });
      await toggle();
      await userEvent.fill(field(), 'client');
      await expect.poll(() => page.getByRole('option').all()).toHaveLength(1);
      await expect.element(option('Mark')).toBeVisible();

      await rerender(
        <TestHost push={push}>
          <label>
            Other field <input />
          </label>
          <SearchDialog onSearch={onSearch}>{notes({ shouldFilter: false })}</SearchDialog>
        </TestHost>,
      );

      await expect.element(option('Client notes')).toBeVisible();
      await expect.element(option('Mark')).toBeVisible();
    });

    it('lists for a query typed without its accents the words that have them', async () => {
      await search({
        children: (
          <SearchDialogContent>
            <SearchDialogItem href="/sign-in">{'\u0110\u0103ng nh\u1eadp'}</SearchDialogItem>
          </SearchDialogContent>
        ),
      });
      await toggle();

      await userEvent.fill(field(), 'dang nhap');
      await userEvent.keyboard('{Enter}');

      await expect.poll(() => push.mock.calls).toEqual([['/sign-in']]);
    });

    it.each([
      { by: 'a key', move: () => userEvent.keyboard('{ArrowDown}') },
      { by: 'the pointer', move: () => userEvent.hover(option('Client list')) },
    ])('opens the first row again in another opening, after the mark was moved by $by', async ({ move }) => {
      await search({
        children: (
          <SearchDialogContent>
            <SearchDialogGroup heading="Notes">
              {hosts}
              <SearchDialogItem href="/clients">Client list</SearchDialogItem>
            </SearchDialogGroup>
          </SearchDialogContent>
        ),
      });
      await toggle();
      await expect.element(option('Client notes')).toHaveAttribute('aria-selected', 'true');
      // The mark is set a frame before the field has focus, and a key pressed in between is lost.
      await expect.element(field()).toHaveFocus();
      await move();
      await expect.element(option('Client list')).toHaveAttribute('aria-selected', 'true');

      await userEvent.keyboard('{Escape}');
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
      await toggle();
      await expect.element(field()).toHaveFocus();
      await userEvent.keyboard('{Enter}');

      await expect.poll(() => push.mock.calls).toEqual([['/client']]);
    });

    describe('an item a component of the host draws', () => {
      function Word(): ReactNode {
        return <span>Drawn</span>;
      }
      const alone = (item: ReactNode) => search({ children: <SearchDialogContent>{item}</SearchDialogContent> });

      it('is refused where it has no text, value or keywords for the query to match', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const caught = vi.fn<(message: string) => void>();
        class Catch extends Component<{ children: ReactNode }, { failed: boolean }> {
          override state = { failed: false };
          static getDerivedStateFromError(): { failed: boolean } {
            return { failed: true };
          }
          override componentDidCatch(error: Error): void {
            caught(error.message);
          }
          override render(): ReactNode {
            return this.state.failed ? null : this.props.children;
          }
        }
        await alone(
          <Catch>
            <SearchDialogItem href="/drawn">
              <Word />
            </SearchDialogItem>
          </Catch>,
        );

        await toggle();

        await expect
          .poll(() => caught.mock.calls)
          .toEqual([
            ['SearchDialogItem "/drawn" needs a value or keywords: its children hold no text a query can match'],
          ]);
      });

      it.each([
        { what: 'a value', item: <SearchDialogItem href="/drawn" value="drawn" children={<Word />} /> },
        { what: 'keywords', item: <SearchDialogItem href="/drawn" keywords={['drawn']} children={<Word />} /> },
        {
          what: 'a value, as an icon alone',
          item: (
            <SearchDialogItem href="/drawn" value="drawn">
              <svg aria-label="Drawn" />
            </SearchDialogItem>
          ),
        },
        {
          what: 'a value, inside an element of its own',
          item: (
            <SearchDialogItem href="/drawn" value="drawn">
              <p>
                <Word />
              </p>
            </SearchDialogItem>
          ),
        },
      ])('is found by $what', async ({ item }) => {
        await alone(item);
        await toggle();

        await userEvent.fill(field(), 'drawn');
        await expect.element(option('Drawn')).toBeVisible();
        await userEvent.keyboard('{Enter}');

        await expect.poll(() => push.mock.calls).toEqual([['/drawn']]);
      });
    });

    describe('and the mark moved', () => {
      let land: (results: SearchDialogResult[]) => void = () => undefined;
      const twoNotes = (
        <SearchDialogContent>
          <SearchDialogResults />
          <CommandGroup heading="Notes">
            {hosts}
            <SearchDialogItem href="/clients">Client list</SearchDialogItem>
          </CommandGroup>
        </SearchDialogContent>
      );
      beforeEach(async () => {
        onSearch.mockImplementation(
          () =>
            new Promise((resolve) => {
              land = resolve;
            }),
        );
        await search({ children: twoNotes });
        await toggle();
        await userEvent.fill(field(), 'client');
        await expect.poll(() => onSearch.mock.calls.length).toBe(1);
      });

      it.each([
        { by: 'a key', move: () => userEvent.keyboard('{ArrowDown}') },
        { by: 'the pointer', move: () => userEvent.hover(option('Client list')) },
      ])('opens on Enter, after the results land, the row it was moved to by $by', async ({ move }) => {
        await move();

        land(PAGES);
        await expect.element(option('Install the client')).toBeVisible();
        await userEvent.keyboard('{Enter}');

        await expect.poll(() => push.mock.calls).toEqual([['/clients']]);
      });

      it('opens the first row again once another query is typed', async () => {
        await userEvent.keyboard('{ArrowDown}');
        await userEvent.fill(field(), 'clien');
        await expect.poll(() => onSearch.mock.calls.length).toBe(2);

        land([{ title: 'Found', url: '/found' }]);
        await expect.element(option('Found')).toBeVisible();
        await userEvent.keyboard('{Enter}');

        await expect.poll(() => push.mock.calls).toEqual([['/found']]);
      });
    });
  });

  it('names its dialog', async () => {
    await search({ messages: { title: 'Find a page' } });

    await toggle();

    await expect.element(page.getByRole('dialog', { name: 'Find a page' })).toBeVisible();
  });

  it('closes on Escape, and hands the focus back', async () => {
    await search();
    const other = page.getByRole('textbox', { name: 'Other field' });
    await userEvent.click(page.getByRole('button', { name: 'Search' }));
    await expect.element(field()).toHaveFocus();

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Search' })).toHaveFocus();
    await expect.element(other).not.toHaveFocus();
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

  it('opens nothing of the query before, while the one typed last is in flight, and says it is searching', async () => {
    onSearch.mockImplementation((query) =>
      query === 'storage'
        ? Promise.resolve([{ title: 'Storage', url: '/guide/storage' }])
        : new Promise(() => undefined),
    );
    await search();
    await toggle();
    await userEvent.fill(field(), 'storage');
    await expect.element(option('Storage')).toBeVisible();

    await userEvent.fill(field(), 'deploy');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => onSearch.mock.calls.at(-1)).toEqual(['deploy']);
    await expect.element(status()).toHaveTextContent('Searching...');
    await userEvent.keyboard('{Enter}');

    expect(push).not.toHaveBeenCalled();
    await expect.element(option('Storage')).not.toBeInTheDocument();
  });

  it('drops the answer of a query typed over, whichever lands last', async () => {
    let answerSlow: (results: SearchDialogResult[]) => void = () => undefined;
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
    answerSlow([
      { title: 'Slow page', url: '/slow' },
      { title: 'Slower page', url: '/slower' },
    ]);

    // Enter goes through the browser, by when a stale answer would have been drawn over this one.
    await userEvent.keyboard('{Enter}');
    expect(push.mock.calls).toEqual([['/fast']]);
  });

  it('announces how many results it lists', async () => {
    await search();

    await toggle();
    await expect.element(status()).toHaveTextContent('Type to search.');
    await userEvent.fill(field(), 'Install');
    await expect.element(status()).toHaveTextContent('2 results');
    await userEvent.fill(field(), 'client');
    await expect.element(status()).toHaveTextContent('1 result');
    await userEvent.fill(field(), 'nothing');

    await expect.element(status()).toHaveTextContent('No results found.');
  });

  it('says that some results could not be loaded, beside those that were', async () => {
    onSearch.mockImplementation((query) =>
      Promise.resolve({ results: query === 'Install' ? PAGES : [], incomplete: true }),
    );
    await search();

    await toggle();
    await userEvent.fill(field(), 'Install');
    await expect.element(option('Install the client')).toBeVisible();
    await expect.element(status()).toHaveTextContent('Some results could not be loaded. Try again.');
    await expect.element(status()).toHaveTextContent('2 results');
    await userEvent.fill(field(), 'nothing');

    await expect.element(status()).toHaveTextContent(/^Some results could not be loaded. Try again.$/);
  });

  it("says it is searching, and that it failed, beside a host's own item the query matches", async () => {
    vi.spyOn(globalThis, 'reportError').mockImplementation(() => undefined);
    let refuse: (error: Error) => void = () => undefined;
    onSearch.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          refuse = reject;
        }),
    );
    await search({
      children: (
        <SearchDialogContent>
          <SearchDialogItem href="/client">Client notes</SearchDialogItem>
          <SearchDialogResults />
        </SearchDialogContent>
      ),
    });

    await toggle();
    await userEvent.fill(field(), 'client');
    await expect.element(option('Client notes')).toBeVisible();
    await expect.element(status()).toHaveTextContent('Searching...');
    await expect.poll(() => onSearch.mock.calls.length).toBe(1);
    refuse(new Error('offline'));

    await expect.element(status()).toHaveTextContent('The search failed. Try again.');
    await expect.element(option('Client notes')).toBeVisible();
  });

  it.each([
    { how: 'rejects', fail: () => Promise.reject(new Error('offline')) },
    {
      how: 'throws',
      fail: () => {
        throw new Error('offline');
      },
    },
  ])('reports an onSearch that $how, once', async ({ fail }) => {
    const report = vi.spyOn(globalThis, 'reportError').mockImplementation(() => undefined);
    onSearch.mockImplementation(fail);
    await search();

    await toggle();
    await userEvent.fill(field(), 'broken');

    await expect.element(status()).toHaveTextContent('The search failed. Try again.');
    expect(report.mock.calls).toEqual([[new Error('offline')]]);
  });

  it('reports the failure of a query typed over, and shows the answer of the one typed last', async () => {
    const report = vi.spyOn(globalThis, 'reportError').mockImplementation(() => undefined);
    let refuse: (error: Error) => void = () => undefined;
    onSearch.mockImplementation((query) =>
      query === 'slow'
        ? new Promise((_resolve, reject) => {
            refuse = reject;
          })
        : Promise.resolve([{ title: 'Fast page', url: '/fast' }]),
    );
    await search();
    await toggle();
    await userEvent.fill(field(), 'slow');
    await expect.poll(() => onSearch.mock.calls).toEqual([['slow']]);
    await userEvent.fill(field(), 'fast');
    await expect.element(option('Fast page')).toBeVisible();

    refuse(new Error('offline'));

    await expect.poll(() => report.mock.calls).toEqual([[new Error('offline')]]);
    await expect.element(option('Fast page')).toBeVisible();
  });

  it('refuses a part outside it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const alone: [string, ReactNode][] = [
      ['SearchDialogTrigger', <SearchDialogTrigger />],
      ['SearchDialogContent', <SearchDialogContent />],
      ['SearchDialogResults', <SearchDialogResults />],
      ['SearchDialogItem', <SearchDialogItem href="/guide">Guide</SearchDialogItem>],
    ];

    for (const [name, part] of alone) {
      await expect(render(<TestHost>{part}</TestHost>)).rejects.toThrow(`${name} must be inside SearchDialog`);
    }
  });

  it('says what the search is doing: waiting for a query, finding nothing, or failing', async () => {
    vi.spyOn(globalThis, 'reportError').mockImplementation(() => undefined);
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
          <SearchDialogTrigger>Chercher</SearchDialogTrigger>
          <SearchDialogContent>
            <CommandGroup heading="Pages">
              <SearchDialogItem href="/guide">Guide</SearchDialogItem>
              <SearchDialogItem href="/client">Client notes</SearchDialogItem>
            </CommandGroup>
            <SearchDialogResults />
          </SearchDialogContent>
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

describe('SearchDialogTrigger', () => {
  const trigger = () => page.getByRole('button', { name: 'Search' });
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
          <SearchDialog onSearch={onSearch} />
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

  it('cuts words its slot has no room for, clear of the control beside it', async () => {
    await render(
      <TestHost push={push}>
        <div style={{ display: 'flex', width: 360 }}>
          <div style={{ width: 256 }}>
            <SearchDialog onSearch={onSearch}>
              <SearchDialogTrigger>Search every page of the handbook and its appendix</SearchDialogTrigger>
            </SearchDialog>
          </div>
          <button type="button">Account</button>
        </div>
      </TestHost>,
    );

    const row = page.getByRole('button', { name: 'Account' }).element().parentElement;
    if (!row) throw new Error('the button has no row');
    expect(await outOfReach(row)).toEqual([]);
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
          <SearchDialog onSearch={onSearch} />
        </div>
      </TestHost>
    );
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(site);
    expect(container.textContent).toContain('Ctrl');

    const root = hydrateRoot(container, site, { onRecoverableError });

    await expect.element(trigger()).toHaveTextContent('\u2318');
    expect(onRecoverableError).not.toHaveBeenCalled();
    root.unmount();
    container.remove();
  });
});
