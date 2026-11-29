'use client';

import { defaultFilter, useCommandState } from 'cmdk';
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
  /** How many options are listed, spoken and not drawn. */
  found: (count: number) => string;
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
  found: (count) => (count === 1 ? '1 result' : `${count} results`),
  failed: 'The search failed. Try again.',
  results: 'Search results',
};

/** Where the search of the query in the field is; what an earlier query found is no part of it. */
type DocsSearchState =
  | { status: 'idle' }
  | { status: 'searching' }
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

/** How the search of `term` ended. */
type DocsSearchAnswer = { term: string } & Extract<DocsSearchState, { status: 'found' | 'failed' }>;

/**
 * What `onSearch` answers for `query`: the answer to another query is none, whichever order they land in. Each
 * failure is reported, one of a query since typed over too.
 */
function useSearch(query: string, onSearch: DocsSearchProps['onSearch']): DocsSearchState {
  const term = query.trim();
  const [answer, setAnswer] = useState<DocsSearchAnswer>();
  const searchFor = useRef(onSearch);
  useEffect(() => {
    searchFor.current = onSearch;
  });

  useEffect(() => {
    setAnswer(undefined);
    if (term === '') return undefined;
    let latest = true;
    const timer = setTimeout(async () => {
      let next: DocsSearchAnswer;
      try {
        next = { term, status: 'found', results: await searchFor.current(term) };
      } catch (error) {
        reportError(error);
        next = { term, status: 'failed' };
      }
      if (latest) setAnswer(next);
    }, SEARCH_DELAY_MS);
    return (): void => {
      latest = false;
      clearTimeout(timer);
    };
  }, [term]);

  if (term === '') return { status: 'idle' };
  return answer?.term === term ? answer : { status: 'searching' };
}

interface DocsSearchProps extends ComponentProps<'div'> {
  /** Answers what `query`, trimmed and never empty, finds; a rejection or a throw shows the `failed` message and is reported. */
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
            <Kbd>{mac ? '\u2318' : 'Ctrl'}</Kbd>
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

/** Opens the value of each option the host answered, which the query never filters or ranks. */
const FOUND = 'docs-search-result ';

/**
 * The dialog the search opens in: its field, then its children, such as a `CommandGroup` of `DocsSearchItem`s the
 * query filters and the `DocsSearchResults`, which it draws alone when it has no children. They keep the order they
 * are composed in, and Enter opens the first of them. A status says what the search is doing.
 */
function DocsSearchContent({ children, filter = defaultFilter, ...props }: ComponentProps<typeof Command>): ReactNode {
  const { messages, open, onOpenChange, query, setQuery } = useDocsSearch('DocsSearchContent');
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={messages.title} description={messages.description}>
      <Command
        data-slot="docs-search-content"
        label={messages.title}
        // Every match scores the same, so cmdk, which sorts by score, moves none.
        filter={(value, search, keywords) => (value.startsWith(FOUND) || filter(value, search, keywords) > 0 ? 1 : 0)}
        {...props}
      >
        <CommandInput placeholder={messages.placeholder} value={query} onValueChange={setQuery} />
        <DocsSearchStatus />
        <CommandList>{children ?? <DocsSearchResults />}</CommandList>
      </Command>
    </CommandDialog>
  );
}

/** What the search is doing, a live region that stays mounted; how many options it lists is spoken and not drawn. */
function DocsSearchStatus(): ReactNode {
  const { messages, search } = useDocsSearch('DocsSearchStatus');
  const listed = useCommandState((state) => state.filtered.count);
  const settled = search.status === 'idle' || search.status === 'found';
  const idle = search.status === 'idle' ? messages.prompt : messages.empty;
  const words = settled ? (listed === 0 ? idle : messages.found(listed)) : messages[search.status];
  return (
    <div data-slot="docs-search-status" role="status">
      {settled && listed > 0 ? (
        <span className="sr-only">{words}</span>
      ) : (
        <div className="cn-command-empty">{words}</div>
      )}
    </div>
  );
}

/** What the search found, a group of `DocsSearchItem`s in the host's order; nothing while it has found nothing. */
function DocsSearchResults(
  props: Omit<ComponentProps<typeof CommandGroup>, 'heading' | 'forceMount' | 'children'>,
): ReactNode {
  const { messages, search } = useDocsSearch('DocsSearchResults');
  if (search.status !== 'found' || search.results.length === 0) return null;
  return (
    <CommandGroup data-slot="docs-search-results" heading={messages.results} {...props}>
      {search.results.map((result, index) => (
        <DocsSearchItem key={`${index} ${result.url}`} href={result.url} value={`${FOUND}${index} ${result.url}`}>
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
