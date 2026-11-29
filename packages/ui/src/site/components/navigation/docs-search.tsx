'use client';

import type { Root } from 'fumadocs-core/page-tree';
import { useDocsSearch, type SearchClient } from 'fumadocs-core/search/client';
import { staticClient } from 'fumadocs-core/search/client/orama-static';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { useAnimatedIcon } from '../../../../registry/bases/base-ui/hooks/use-animated-icon';
import { pageTreeGroups } from '../../lib/page-tree';
import { CommandMenu, CommandMenuItem } from '../../../../registry/bases/base-ui/components/navigation/command-menu';
import { useCommandShortcut } from '../../../../registry/bases/base-ui/hooks/use-command-shortcut';
import { Button } from '../../../../registry/bases/base-ui/ui/button';
import { CommandEmpty, CommandGroup, CommandInput, CommandList } from '../../../../registry/bases/base-ui/ui/command';
import { Kbd, KbdGroup } from '../../../../registry/bases/base-ui/ui/kbd';
import { SearchIcon } from '../../../../registry/bases/base-ui/icons/lucide/search-icon';
import type { Platform } from '../../types/platform';
import type { SiteNavItem } from '../../types/site-nav-item';

// One client per index list and platform for the page's lifetime: a client fetches its index once, so a
// client built per render would fetch it again each time the header renders.
const searchClients = new Map<string, SearchClient>();

/**
 * The search over the indexes `api` exports at build, which finds only the pages `platform` tagged. It
 * asks every index and lists their results in `api` order; a result whose URL an earlier index listed
 * is left out, so a page two indexes hold shows once. An index that fails is skipped; the search fails
 * only when every index does.
 */
function searchClient(api: string | string[], platform: Platform): SearchClient {
  const froms = Array.isArray(api) ? api : [api];
  // The order stays in the key: it decides which index's copy of a page two indexes hold is the one shown.
  const key = `${platform} ${froms.join(' ')}`;
  let client = searchClients.get(key);
  if (!client) {
    const clients = froms.map((from) => staticClient({ from, tag: platform }));
    client = {
      async search(query) {
        const answers = await Promise.allSettled(clients.map((each) => each.search(query)));
        const failed = answers.find((answer) => answer.status === 'rejected');
        if (failed && answers.every((answer) => answer.status === 'rejected')) throw failed.reason;
        const seen = new Set<string>();
        const merged: Awaited<ReturnType<SearchClient['search']>> = [];
        for (const answer of answers) {
          if (answer.status === 'rejected') continue;
          merged.push(...answer.value.filter((result) => !seen.has(result.url)));
          for (const result of answer.value) seen.add(result.url);
        }
        return merged;
      },
    };
    searchClients.set(key, client);
  }
  return client;
}

/** Whether this browser runs on macOS, where the search shortcut is Command-K rather than Ctrl+K. */
function isMac(): boolean {
  return typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac');
}

interface DocsSearchProps {
  /** The docs page tree, whose groups the menu lists and filters as the query is typed. */
  tree: Root;
  /** The site's sections, listed first. */
  navItems?: SiteNavItem[];
  /** The platform whose pages' text the index searches. */
  platform?: Platform;
  /** Where the search index is served; the browser reads it once and searches it. Several are searched as one, in this order. */
  api: string | string[];
  /**
   * Where a found heading or text opens, given the URL the index lists it at; as listed when omitted. On
   * native, the index lists each component page under the default engine.
   */
  resultHref?: (url: string) => string;
}

/**
 * The docs search, the registry's `CommandMenu`, opened from the header, by Ctrl+K or Cmd+K, or by `/`
 * outside a field. It lists the site's sections and the docs' pages, filtered by the query, and below
 * them the headings and text the search index finds. Choosing one navigates to it; closing it drops
 * the query.
 */
function DocsSearch({ tree, navItems = [], platform = 'web', api, resultHref }: DocsSearchProps): ReactNode {
  const { push } = useHost();
  const [open, setOpen] = useState(false);
  // Stable for the server and the first client render, then corrected once mounted, so hydration
  // never compares a platform-specific hint against the one it prerendered. macOS draws its Command key
  // as the place-of-interest sign, which the source spells as an escape to stay plain ASCII.
  const [modifierKey, setModifierKey] = useState('Ctrl');
  const searchIcon = useAnimatedIcon();
  const { search, setSearch, query } = useDocsSearch({ client: searchClient(api, platform) });
  const groups = useMemo(() => pageTreeGroups(tree), [tree]);

  useEffect(() => {
    if (isMac()) setModifierKey('\u2318');
  }, []);

  const onOpenChange = (next: boolean): void => {
    setOpen(next);
    if (!next) setSearch('');
  };

  // Ctrl+K belongs to a field the page has focused, but the menu's own input hands it back to close.
  useCommandShortcut({ key: 'k', ignoreEditable: !open, onTrigger: () => onOpenChange(!open) });
  useCommandShortcut({ key: '/', mod: false, ignoreEditable: true, onTrigger: () => onOpenChange(true) });

  return (
    <>
      {/*
        It gives up its width before the header overflows, as a style's wider type leaves less of it: the field
        shows where the width holds it, and the icon where it does not.
      */}
      <div className="@container flex w-10 min-w-10 justify-end md:w-48 xl:w-64">
        <Button
          variant="outline"
          className="hidden w-full justify-start @min-[10rem]:flex"
          onClick={() => setOpen(true)}
        >
          {/* The button is named once; the width-dependent labels and the shortcut hint are what is drawn. */}
          <span className="sr-only">Search documentation</span>
          <span aria-hidden className="hidden min-w-0 truncate xl:inline">
            Search documentation...
          </span>
          <span aria-hidden className="min-w-0 truncate xl:hidden">
            Search...
          </span>
          <KbdGroup aria-hidden className="ml-auto">
            <Kbd>{modifierKey}</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="@min-[10rem]:hidden"
          onClick={() => setOpen(true)}
          {...searchIcon.handlers}
        >
          <SearchIcon ref={searchIcon.ref} />
          <span className="sr-only">Search documentation</span>
        </Button>
      </div>
      <CommandMenu
        open={open}
        onOpenChange={onOpenChange}
        title="Search documentation"
        description="Find a page or a heading."
      >
        <CommandInput placeholder="Search documentation..." onValueChange={setSearch} />
        <CommandList>
          <CommandEmpty>{query.isLoading ? 'Searching...' : 'No results found.'}</CommandEmpty>
          {navItems.length > 0 ? (
            <CommandGroup heading="Sections">
              {navItems.map((item) => (
                <CommandMenuItem
                  key={item.href}
                  value={`section ${item.href}`}
                  keywords={[item.label]}
                  onSelect={() => push(item.href)}
                >
                  {item.label}
                </CommandMenuItem>
              ))}
            </CommandGroup>
          ) : null}
          {groups.map((group) => (
            <CommandGroup key={group.pages[0]?.url} heading={group.name}>
              {group.pages.map((page) => (
                <CommandMenuItem
                  key={page.url}
                  value={`page ${page.url}`}
                  keywords={[String(page.name ?? ''), String(group.name ?? '')]}
                  onSelect={() => push(page.url)}
                >
                  {page.name}
                </CommandMenuItem>
              ))}
            </CommandGroup>
          ))}
          <DocsSearchResults
            query={query}
            search={search}
            onSelect={(url) => push(resultHref ? resultHref(url) : url)}
          />
        </CommandList>
      </CommandMenu>
    </>
  );
}

type DocsSearchQuery = ReturnType<typeof useDocsSearch>['query'];

interface DocsSearchResultsProps {
  query: DocsSearchQuery;
  search: string;
  /** Called with the chosen result's URL. */
  onSelect: (url: string) => void;
}

/**
 * What the index finds: headings and text. A page hit is left out, since every page is already listed
 * by name above, and a one-word text hit or a repeated text says nothing new. The index has matched
 * these already, stemmed words included, so the menu's own filter never hides them.
 */
function DocsSearchResults({ query, search, onSelect }: DocsSearchResultsProps): ReactNode {
  const results = useMemo(() => {
    if (!Array.isArray(query.data)) return [];
    return query.data.filter(
      (item, index, all) =>
        item.type !== 'page' &&
        !(item.type === 'text' && item.content.trim().split(/\s+/).length <= 1) &&
        index === all.findIndex((other) => other.content === item.content),
    );
  }, [query.data]);

  if (!search.trim() || results.length === 0) return null;

  return (
    <CommandGroup heading="Search results" forceMount>
      {results.map((item) => (
        <CommandMenuItem key={item.id} value={`result ${item.id}`} forceMount onSelect={() => onSelect(item.url)}>
          <span className="truncate">
            <DocsSearchResultMarks text={item.content.replace(/`/g, '')} />
          </span>
        </CommandMenuItem>
      ))}
    </CommandGroup>
  );
}

/** `text` with each term the index marked drawn in bold. */
function DocsSearchResultMarks({ text }: { text: string }): ReactNode {
  return text
    .split(/<mark>(.*?)<\/mark>/g)
    .map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part));
}

export { DocsSearch };
