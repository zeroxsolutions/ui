'use client';

import { useCommandState } from 'cmdk';
import {
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { useCommandShortcut } from '@/registry/bases/base-ui/hooks/use-command-shortcut';
import { useHydrated } from '@/registry/bases/base-ui/hooks/use-hydrated';
import { SearchIcon } from '@/registry/bases/base-ui/icons/lucide/search-icon';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { foldedFilter } from '@/registry/bases/base-ui/lib/folded-filter';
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
interface SearchDialogResult {
  title: ReactNode;
  url: string;
  /** The text the query was found in, under the title. */
  excerpt?: string;
}

/** What a search found where part of what it searches may have failed. */
interface SearchDialogFound {
  results: readonly SearchDialogResult[];
  /** Whether a part of what is searched failed, which the dialog says beside the results. */
  incomplete?: boolean;
}

/** The words the search speaks. */
interface SearchDialogMessages {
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
  /** Shown beside the results where a part of what is searched failed. */
  incomplete: string;
  /** Names the group of what the search found. */
  results: string;
}

const DEFAULT_SEARCH_DIALOG_MESSAGES: Readonly<SearchDialogMessages> = {
  title: 'Search documentation',
  description: 'Find a page or a heading.',
  placeholder: 'Search documentation...',
  prompt: 'Type to search.',
  searching: 'Searching...',
  empty: 'No results found.',
  found: (count) => (count === 1 ? '1 result' : `${count} results`),
  failed: 'The search failed. Try again.',
  incomplete: 'Some results could not be loaded. Try again.',
  results: 'Search results',
};

/** Where the search of the query in the field is; what an earlier query found is no part of it. */
type SearchDialogState =
  | { status: 'idle' }
  | { status: 'searching' }
  | ({ status: 'found' } & SearchDialogFound)
  | { status: 'failed' };

type CommandFilter = NonNullable<ComponentProps<typeof Command>['filter']>;

interface SearchDialogContextValue {
  messages: SearchDialogMessages;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  setQuery: (query: string) => void;
  search: SearchDialogState;
}

const [SearchDialogProvider, useSearchDialog] = createFamilyContext<SearchDialogContextValue>('SearchDialog');

/** How long the query rests before it is searched, in milliseconds, so a word is one search rather than one per letter. */
const SEARCH_DELAY_MS = 100;

/** How the search of `term` ended. */
type SearchDialogAnswer = { term: string } & Extract<SearchDialogState, { status: 'found' | 'failed' }>;

/**
 * What `onSearch` answers for `query`: the answer to another query is none, whichever order they land in. Each
 * failure is reported, one of a query since typed over too.
 */
function useSearch(query: string, onSearch: SearchDialogProps['onSearch']): SearchDialogState {
  const term = query.trim();
  const [answer, setAnswer] = useState<SearchDialogAnswer>();
  const searchFor = useRef(onSearch);
  useEffect(() => {
    searchFor.current = onSearch;
  });

  useEffect(() => {
    setAnswer(undefined);
    if (term === '') return undefined;
    let latest = true;
    const timer = setTimeout(async () => {
      let next: SearchDialogAnswer;
      try {
        const found = await searchFor.current(term);
        next = { term, status: 'found', ...('results' in found ? found : { results: found }) };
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

interface SearchDialogProps extends ComponentProps<'div'> {
  /** Answers what `query`, trimmed and never empty, finds; a rejection or a throw shows the `failed` message and is reported. */
  onSearch: (query: string) => Promise<readonly SearchDialogResult[] | SearchDialogFound>;
  /** The words it speaks, in place of the English ones. */
  messages?: Partial<SearchDialogMessages>;
}

/**
 * The docs search, opened by its trigger, by Ctrl+K or Cmd+K, or by `/` outside a field. It fetches nothing: the host
 * answers each query through `onSearch`, and a result picked opens through the host's router. Closing it drops the
 * query. Given no children it draws a trigger and a dialog of the results. It fills the width of the slot it is in.
 */
function SearchDialog({ onSearch, messages, className, children, ...props }: SearchDialogProps): ReactNode {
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
    <SearchDialogProvider
      value={{
        messages: { ...DEFAULT_SEARCH_DIALOG_MESSAGES, ...messages },
        open,
        onOpenChange,
        query,
        setQuery,
        search,
      }}
    >
      <div data-slot="search-dialog" className={cn('w-full min-w-10', className)} {...props}>
        {children ?? (
          <>
            <SearchDialogTrigger />
            <SearchDialogContent />
          </>
        )}
      </div>
    </SearchDialogProvider>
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
function SearchDialogTrigger({ className, children, ...props }: ComponentProps<'div'>): ReactNode {
  const { messages, onOpenChange } = useSearchDialog('SearchDialogTrigger');
  const icon = useAnimatedIcon();
  // The key this system names is known in the browser alone, so the page hydrates with the one the server drew.
  const mac = useHydrated() && isMac();
  const label = children ?? messages.title;
  return (
    <div data-slot="search-dialog-trigger" className={cn('@container flex justify-end', className)} {...props}>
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

/** Matches a host's item against the query, as cmdk's `filter` does; none where the host turned filtering off. */
const [SearchDialogFilterProvider, useSearchDialogFilter] = createFamilyContext<CommandFilter | undefined>(
  'SearchDialogContent',
);

/** The keys cmdk moves the mark with, `n`, `j`, `p` and `k` while Ctrl is held. */
function movesMark(event: KeyboardEvent): boolean {
  return (
    ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key) ||
    (event.ctrlKey && ['n', 'j', 'p', 'k'].includes(event.key))
  );
}

/**
 * The dialog the search opens in: its field, then its children, such as a `SearchDialogGroup` of `SearchDialogItem`s the
 * query filters and the `SearchDialogResults`, which it draws alone when it has no children. They stay in the order they
 * are composed in, and Enter opens the first listed until the reader moves the mark. A status says what the search is
 * doing.
 */
function SearchDialogContent({
  children,
  filter = foldedFilter,
  shouldFilter = true,
  onKeyDown,
  onPointerMove,
  ...props
}: ComponentProps<typeof Command>): ReactNode {
  const { messages, open, onOpenChange, query, setQuery } = useSearchDialog('SearchDialogContent');
  const [marked, setMarked] = useState('');
  const moved = useRef(false);
  return (
    <SearchDialogFilterProvider value={shouldFilter ? filter : undefined}>
      <CommandDialog open={open} onOpenChange={onOpenChange} title={messages.title} description={messages.description}>
        <Command
          data-slot="search-dialog-content"
          label={messages.title}
          value={marked}
          onValueChange={setMarked}
          {...props}
          // cmdk's own filter also sorts, which moves an item outside a group below every group.
          shouldFilter={false}
          onKeyDown={(event) => {
            if (movesMark(event)) moved.current = true;
            onKeyDown?.(event);
          }}
          onPointerMove={(event) => {
            if (event.target instanceof Element && event.target.closest('[role=option]')) moved.current = true;
            onPointerMove?.(event);
          }}
        >
          <CommandInput
            placeholder={messages.placeholder}
            value={query}
            onValueChange={(next) => {
              moved.current = false;
              setQuery(next);
            }}
          />
          <SearchDialogStatus />
          <CommandList>{children ?? <SearchDialogResults />}</CommandList>
          <SearchDialogMark moved={moved} onMark={setMarked} />
        </Command>
      </CommandDialog>
    </SearchDialogFilterProvider>
  );
}

/**
 * Marks the first option each time the dialog opens or the search lands, unless the reader has moved the mark: cmdk marks one only where
 * none is marked, so an option listed above the marked one later is passed over. It draws an element no one sees, from
 * which the list is found.
 */
function SearchDialogMark({
  moved,
  onMark,
}: {
  moved: RefObject<boolean>;
  onMark: (value: string) => void;
}): ReactNode {
  const { open, search } = useSearchDialog('SearchDialogMark');
  const listed = useCommandState((state) => state.filtered.count);
  const at = useRef<HTMLSpanElement>(null);
  // The mark is kept above the dialog, whose each opening starts with it unmoved.
  useLayoutEffect(() => {
    if (open) moved.current = false;
  }, [open, moved]);
  useLayoutEffect(() => {
    if (moved.current) return;
    const first = at.current?.parentElement?.querySelector('[role=option]:not([aria-disabled=true])');
    onMark(first?.getAttribute('data-value') ?? '');
  }, [open, search.status, listed, moved, onMark]);
  return <span ref={at} data-slot="search-dialog-mark" hidden />;
}

/** What the search is doing, a live region that stays mounted; how many options it lists is spoken and not drawn. */
function SearchDialogStatus(): ReactNode {
  const { messages, search } = useSearchDialog('SearchDialogStatus');
  const listed = useCommandState((state) => state.filtered.count);
  const settled = search.status === 'idle' || search.status === 'found';
  const idle = search.status === 'idle' ? messages.prompt : messages.empty;
  const words = settled ? (listed === 0 ? idle : messages.found(listed)) : messages[search.status];
  const incomplete = search.status === 'found' && search.incomplete === true;
  return (
    <div data-slot="search-dialog-status" role="status">
      {settled && listed > 0 ? <span className="sr-only">{words}</span> : null}
      {incomplete ? <div className="cn-command-empty">{messages.incomplete}</div> : null}
      {!incomplete && (!settled || listed === 0) ? <div className="cn-command-empty">{words}</div> : null}
    </div>
  );
}

/** What the search found, a group of `SearchDialogItem`s in the host's order; nothing while it has found nothing. */
function SearchDialogResults(
  props: Omit<ComponentProps<typeof CommandGroup>, 'heading' | 'forceMount' | 'children'>,
): ReactNode {
  const { messages, search } = useSearchDialog('SearchDialogResults');
  if (search.status !== 'found' || search.results.length === 0) return null;
  return (
    <CommandGroup data-slot="search-dialog-results" heading={messages.results} {...props}>
      {search.results.map((result, index) => (
        <SearchDialogOption key={`${index} ${result.url}`} href={result.url} value={`result ${index} ${result.url}`}>
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{result.title}</span>
            {result.excerpt === undefined ? null : (
              <span className="text-muted-foreground truncate text-xs">{result.excerpt}</span>
            )}
          </span>
        </SearchDialogOption>
      ))}
    </CommandGroup>
  );
}

interface SearchDialogItemProps extends ComponentProps<typeof CommandItem> {
  /** Where it leads, opened through the host's router as it is picked. */
  href: string;
}

/** A group of `SearchDialogItem`s under its `heading`, hidden while the query matches none of them. */
function SearchDialogGroup({ className, ...props }: ComponentProps<typeof CommandGroup>): ReactNode {
  return (
    <CommandGroup
      data-slot="search-dialog-group"
      className={cn('not-has-[[role=option]]:hidden', className)}
      {...props}
    />
  );
}

/** The words `node` is written with; those a component draws for itself are not among them. */
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

/**
 * A place to go, listed while the query matches its `value`, or the words among its children, or its `keywords`.
 * Picked, it runs its `onSelect`, closes the search and opens `href`.
 * @throws where the query filters it and it has none of the three, as an item whose words a component draws
 */
function SearchDialogItem(props: SearchDialogItemProps): ReactNode {
  const { query } = useSearchDialog('SearchDialogItem');
  const filter = useSearchDialogFilter('SearchDialogItem');
  const term = query.trim();
  const { keywords = [] } = props;
  const value = props.value?.trim() || textOf(props.children).trim();
  if (filter && value === '' && keywords.length === 0) {
    throw new Error(
      `SearchDialogItem "${props.href}" needs a value or keywords: its children hold no text a query can match`,
    );
  }
  if (filter && term !== '' && filter(value, term, keywords) <= 0) return null;
  return <SearchDialogOption data-slot="search-dialog-item" {...props} />;
}

function SearchDialogOption({ href, onSelect, ...props }: SearchDialogItemProps): ReactNode {
  const { push } = useHost();
  const { onOpenChange } = useSearchDialog('SearchDialogOption');
  return (
    <CommandItem
      data-slot="search-dialog-item"
      onSelect={(value) => {
        onSelect?.(value);
        onOpenChange(false);
        push(href);
      }}
      {...props}
    />
  );
}

export {
  SearchDialog,
  SearchDialogTrigger,
  SearchDialogContent,
  SearchDialogResults,
  SearchDialogGroup,
  SearchDialogItem,
};
export type { SearchDialogResult, SearchDialogFound, SearchDialogMessages, SearchDialogProps, SearchDialogItemProps };
