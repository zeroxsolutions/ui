'use client';

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { useCommandShortcut } from '@/registry/bases/base-ui/hooks/use-command-shortcut';
import { useHydrated } from '@/registry/bases/base-ui/hooks/use-hydrated';
import { SearchIcon } from '@/registry/bases/base-ui/icons/lucide/search-icon';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { useHost } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/registry/bases/base-ui/ui/command';
import { Kbd, KbdGroup } from '@/registry/bases/base-ui/ui/kbd';

/** One place a search found. */
interface DocsSearchResult {
  title: string;
  url: string;
  /** The text the query was found in, under the title. */
  excerpt?: string;
}

/** The words the search speaks. */
interface DocsSearchMessages {
  /** Names the dialog, its field and the button that opens it. */
  title: string;
  description: string;
  placeholder: string;
  /** Shown before a query. */
  prompt: string;
  searching: string;
  empty: string;
  failed: string;
  /** Names the group of what the search found. */
  results: string;
}

const DEFAULT_DOCS_SEARCH_MESSAGES: Readonly<DocsSearchMessages> = {
  title: 'Search documentation',
  description: 'Find a page or a heading.',
  placeholder: 'Search documentation...',
  prompt: 'Type to search.',
  searching: 'Searching...',
  empty: 'No results found.',
  failed: 'The search failed. Try again.',
  results: 'Search results',
};

/** A search in flight keeps what the last one found, so the list does not empty between two keystrokes. */
type DocsSearchState =
  | { status: 'idle' }
  | { status: 'searching'; results: readonly DocsSearchResult[] }
  | { status: 'found'; results: readonly DocsSearchResult[] }
  | { status: 'failed' };

interface DocsSearchContextValue {
  messages: DocsSearchMessages;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  setQuery: (query: string) => void;
  search: DocsSearchState;
}

const [DocsSearchProvider, useDocsSearch] = createFamilyContext<DocsSearchContextValue>('DocsSearch');

/** How long the query rests before it is searched, in milliseconds, so a word is one search rather than one per letter. */
const SEARCH_DELAY_MS = 100;

/** What `onSearch` answers for `query`, the last query's answer alone, whichever order the answers land in. */
function useSearch(query: string, onSearch: DocsSearchProps['onSearch']): DocsSearchState {
  const [search, setSearch] = useState<DocsSearchState>({ status: 'idle' });
  const searchFor = useRef(onSearch);
  useEffect(() => {
    searchFor.current = onSearch;
  });

  useEffect(() => {
    const term = query.trim();
    if (term === '') {
      setSearch({ status: 'idle' });
      return undefined;
    }
    let latest = true;
    setSearch((last) => ({ status: 'searching', results: 'results' in last ? last.results : [] }));
    const timer = setTimeout(async () => {
      let next: DocsSearchState;
      try {
        next = { status: 'found', results: await searchFor.current(term) };
      } catch {
        next = { status: 'failed' };
      }
      if (latest) setSearch(next);
    }, SEARCH_DELAY_MS);
    return (): void => {
      latest = false;
      clearTimeout(timer);
    };
  }, [query]);

  return search;
}

interface DocsSearchProps extends ComponentProps<'div'> {
  /** Answers what `query`, trimmed and never empty, finds; a rejection shows the `failed` message. */
  onSearch: (query: string) => Promise<readonly DocsSearchResult[]>;
  /** The words it speaks, in place of the English ones. */
  messages?: Partial<DocsSearchMessages>;
}

/**
 * The docs search, opened by its trigger, by Ctrl+K or Cmd+K, or by `/` outside a field. It fetches nothing: the host
 * answers each query through `onSearch`, and a result picked opens through the host's router. Closing it drops the
 * query. Given no children it draws a trigger and a dialog of the results. It fills the width of the slot it is in.
 */
function DocsSearch({ onSearch, messages, className, children, ...props }: DocsSearchProps): ReactNode {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const search = useSearch(query, onSearch);
  const onOpenChange = (next: boolean): void => {
    setOpen(next);
    if (!next) setQuery('');
  };

  // Ctrl+K belongs to a field the page has focused, but the dialog's own field hands it back to close.
  useCommandShortcut({ key: 'k', ignoreEditable: !open, onTrigger: () => onOpenChange(!open) });
  useCommandShortcut({ key: '/', mod: false, ignoreEditable: true, onTrigger: () => onOpenChange(true) });

  return (
    <DocsSearchProvider
      value={{
        messages: { ...DEFAULT_DOCS_SEARCH_MESSAGES, ...messages },
        open,
        onOpenChange,
        query,
        setQuery,
        search,
      }}
    >
      <div data-slot="docs-search" className={cn('w-full min-w-10', className)} {...props}>
        {children ?? (
          <>
            <DocsSearchTrigger />
            <DocsSearchContent />
          </>
        )}
      </div>
    </DocsSearchProvider>
  );
}

/** Whether this browser runs on macOS, where the search's shortcut is Command-K rather than Ctrl+K. */
function isMac(): boolean {
  return navigator.userAgent.includes('Mac');
}

/**
 * What opens the search: a button drawn as a field with the shortcut's hint where its slot is 160px or wider, and an
 * icon button below that. Its children are its words, the `title` message when it has none.
 */
function DocsSearchTrigger({ className, children, ...props }: ComponentProps<'div'>): ReactNode {
  const { messages, onOpenChange } = useDocsSearch('DocsSearchTrigger');
  const icon = useAnimatedIcon();
  // The key this system names is known in the browser alone, so the page hydrates with the one the server drew.
  const mac = useHydrated() && isMac();
  const label = children ?? messages.title;
  return (
    <div data-slot="docs-search-trigger" className={cn('@container flex justify-end', className)} {...props}>
      {/* No step of the container scale is this narrow: below it, the words leave no room for the hint. */}
      <div className="hidden w-full min-w-0 @min-[10rem]:grid">
        <Button variant="outline" onClick={() => onOpenChange(true)}>
          <span className="min-w-0 flex-1 truncate text-left">{label}</span>
          <KbdGroup aria-hidden>
            {/* macOS draws its Command key as the place-of-interest sign. */}
            <Kbd>{mac ? '⌘' : 'Ctrl'}</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </Button>
      </div>
      <div className="@min-[10rem]:hidden">
        <Button variant="ghost" size="icon" onClick={() => onOpenChange(true)} {...icon.handlers}>
          <SearchIcon ref={icon.ref} aria-hidden />
          <span className="sr-only">{label}</span>
        </Button>
      </div>
    </div>
  );
}

/**
 * The dialog the search opens in: its field, then its children, such as a `CommandGroup` of `DocsSearchItem`s the
 * query filters and the `DocsSearchResults`, which it draws alone when it has no children.
 */
function DocsSearchContent({ children, ...props }: ComponentProps<typeof Command>): ReactNode {
  const { messages, open, onOpenChange, query, setQuery, search } = useDocsSearch('DocsSearchContent');
  const { prompt, searching, empty, failed } = messages;
  const found = 'results' in search && search.results.length > 0;
  const status = { idle: prompt, searching, found: empty, failed }[search.status];
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={messages.title} description={messages.description}>
      <Command data-slot="docs-search-content" label={messages.title} {...props}>
        <CommandInput placeholder={messages.placeholder} value={query} onValueChange={setQuery} />
        <CommandList>
          {found ? null : <CommandEmpty>{status}</CommandEmpty>}
          {children ?? <DocsSearchResults />}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

/** What the search found, a group of `DocsSearchItem`s; nothing while it has found nothing. The field's own filter never hides one. */
function DocsSearchResults(
  props: Omit<ComponentProps<typeof CommandGroup>, 'heading' | 'forceMount' | 'children'>,
): ReactNode {
  const { messages, search } = useDocsSearch('DocsSearchResults');
  if (!('results' in search) || search.results.length === 0) return null;
  return (
    <CommandGroup data-slot="docs-search-results" heading={messages.results} forceMount {...props}>
      {search.results.map((result, index) => (
        <DocsSearchItem
          key={`${index} ${result.url}`}
          href={result.url}
          value={`result ${index} ${result.url}`}
          forceMount
        >
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{result.title}</span>
            {result.excerpt === undefined ? null : (
              <span className="text-muted-foreground truncate text-xs">{result.excerpt}</span>
            )}
          </span>
        </DocsSearchItem>
      ))}
    </CommandGroup>
  );
}

interface DocsSearchItemProps extends ComponentProps<typeof CommandItem> {
  /** Where it leads, opened through the host's router as it is picked. */
  href: string;
}

/** A place to go: picked, it closes the search and opens `href`. Its `onSelect` runs first. */
function DocsSearchItem({ href, onSelect, ...props }: DocsSearchItemProps): ReactNode {
  const { push } = useHost();
  const { onOpenChange } = useDocsSearch('DocsSearchItem');
  return (
    <CommandItem
      data-slot="docs-search-item"
      onSelect={(value) => {
        onSelect?.(value);
        onOpenChange(false);
        push(href);
      }}
      {...props}
    />
  );
}

export { DocsSearch, DocsSearchTrigger, DocsSearchContent, DocsSearchResults, DocsSearchItem };
export type { DocsSearchResult, DocsSearchMessages, DocsSearchProps, DocsSearchItemProps };
