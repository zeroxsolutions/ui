'use client';

import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { useHydrated } from '../../../../registry/bases/base-ui/hooks/use-hydrated';
import { createFamilyContext } from '../../../../registry/bases/base-ui/lib/family-context';
import { useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { usePlatformChoice } from '../../hooks/use-platform-choice';
import { iconSearch, type IconSearch } from '../../lib/icon-search';
import { filterIconSets, iconExportName, type IconSet } from '../../lib/icon-sets';
import { installLine } from '../../lib/install-line';
import { Input } from '../../../../registry/bases/base-ui/ui/input';
import { NATIVE_ENGINES } from '../../constants/native-engines';
import { EngineTabs, EngineTabsContent } from '../navigation/engine-tabs';
import { PlatformTabs, PlatformTabsContent } from '../navigation/platform-tabs';
import { NativeAddCommand } from './native-add-command';
import {
  SourceCodeCard,
  SourceCodeCardActions,
  SourceCodeCardCode,
  SourceCodeCardContent,
  SourceCodeCardCopy,
  SourceCodeCardHeader,
  SourceCodeCardLanguage,
  SourceCodeCardTitle,
} from './source-code-card';

interface IconGalleryContextValue {
  /** What the reader typed in the search box, a beat behind it, so typing stays quick while a long grid redraws. */
  query: string;
  /** The item name of the icon the reader picked; `undefined` before a pick. */
  picked: string | undefined;
  /** Picks the icon with this item name, which the install panel then shows. */
  onPick: (name: string) => void;
  search: IconSearch;
  /** The URL's search, read once the page has hydrated. */
  state: ReturnType<IconSearch['read']>['state'];
  box: RefObject<HTMLInputElement | null>;
  onType: (term: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  sets: IconSet[];
  usage: (set: string, glyph: string) => string;
  /** Goes up by one with each pick, so the panel moves focus for a second pick of the same icon too. */
  pickCount: number;
  nativeOrigin: string | undefined;
}

const [IconGalleryProvider, useIconGalleryFamily] = createFamilyContext<IconGalleryContextValue>('IconGallery');

/**
 * What a gallery's grid draws by: the text the reader typed, the icon they picked, and what picks one. Throws
 * outside an `IconGallery`.
 */
function useIconGallery(): Pick<IconGalleryContextValue, 'query' | 'picked' | 'onPick'> {
  const { query, picked, onPick } = useIconGalleryFamily('useIconGallery');
  return { query, picked, onPick };
}

interface IconGalleryProps extends ComponentProps<'div'> {
  sets: IconSet[];
  /**
   * The usage snippet of the icon `glyph` of `set`; the web's, a control playing it from pointer and focus,
   * when left out.
   */
  usage?: (set: string, glyph: string) => string;
  /**
   * The origin the React Native registry is served from. Given, the install panel adds a React Native tab, which
   * installs the native item of the picked icon's name; left out, the panel holds the web's install alone.
   */
  nativeOrigin?: string;
}

/** How long typing pauses before the URL takes what the box holds. */
const PAUSE_MS = 300;

/** How a web app imports and holds the icon `glyph` of `set`, at the path the CLI writes it to. */
function iconGalleryUsage(set: string, glyph: string): string {
  const name = iconExportName(glyph);
  return [
    "import { useRef } from 'react';",
    `import { ${name}, type ${name}Handle } from '@/components/general/${set}/${glyph}-icon';`,
    '',
    `const icon = useRef<${name}Handle>(null);`,
    '',
    '// The control holding the icon plays it: icon.current?.startAnimation() as the',
    '// control is pointed at or focused, icon.current?.stopAnimation() as it is left.',
    `<${name} ref={icon} size={16} />`,
  ].join('\n');
}

interface IconGalleryCodeProps {
  code: string;
  language: string;
  copyLabel: string;
}

/** A code block of the install panel, with its own copy button. */
function IconGalleryCode({ code, language, copyLabel }: IconGalleryCodeProps): ReactNode {
  return (
    <SourceCodeCard data-slot="icon-gallery-code" code={code} language={language}>
      <SourceCodeCardHeader>
        <SourceCodeCardTitle>
          <SourceCodeCardLanguage>{language}</SourceCodeCardLanguage>
        </SourceCodeCardTitle>
        <SourceCodeCardActions>
          <SourceCodeCardCopy label={copyLabel} />
        </SourceCodeCardActions>
      </SourceCodeCardHeader>
      <SourceCodeCardContent>
        <SourceCodeCardCode />
      </SourceCodeCardContent>
    </SourceCodeCard>
  );
}

/**
 * The install line and the usage of the picked icon, under its glyph's name; where the gallery has a `nativeOrigin`,
 * the install line in a React tab beside the native install, one tab per engine, and the usage, which is the web's,
 * under React only.
 * Before a pick, how to make one. Each pick moves focus to that name and brings the panel into view, so a keyboard,
 * a screen reader and a phone all land on what the pick showed, which follows the whole grid.
 */
function IconGalleryInstall({ className, ...props }: ComponentProps<'section'>): ReactNode {
  const { sets, picked, pickCount, usage, nativeOrigin } = useIconGalleryFamily('IconGalleryInstall');
  const { platform } = usePlatformChoice();
  const headingId = useId();
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (pickCount === 0) return;
    heading.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: 'nearest' });
  }, [pickCount]);

  const icon = sets
    .flatMap(({ set, icons }) => icons.map((each) => ({ set, ...each })))
    .find((each) => each.name === picked);
  if (!icon) {
    return (
      <p data-slot="icon-gallery-install" className={cn('text-muted-foreground text-sm', className)}>
        Pick an icon to see its install line and its usage.
      </p>
    );
  }

  const install = <IconGalleryCode code={installLine(icon.name)} language="bash" copyLabel="Copy the install line" />;

  return (
    <section
      data-slot="icon-gallery-install"
      aria-labelledby={headingId}
      className={cn('flex flex-col gap-4', className)}
      {...props}
      ref={panel}
    >
      <h2 id={headingId} ref={heading} tabIndex={-1} className="font-mono text-lg font-semibold outline-none">
        {icon.glyph}
      </h2>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Install</h3>
        {nativeOrigin === undefined ? (
          install
        ) : (
          <PlatformTabs>
            <PlatformTabsContent platform="react">{install}</PlatformTabsContent>
            <PlatformTabsContent platform="react-native">
              <EngineTabs>
                {NATIVE_ENGINES.map((engine) => (
                  <EngineTabsContent key={engine} engine={engine}>
                    <NativeAddCommand name={icon.name} engine={engine} origin={nativeOrigin} />
                  </EngineTabsContent>
                ))}
              </EngineTabs>
            </PlatformTabsContent>
          </PlatformTabs>
        )}
      </div>
      {nativeOrigin === undefined || platform === 'react' ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Usage</h3>
          <IconGalleryCode code={usage(icon.set, icon.glyph)} language="tsx" copyLabel="Copy the usage" />
        </div>
      ) : null}
    </section>
  );
}

/** How many icons the search leaves, that it leaves none, or that there are none to search. */
function iconGalleryStatus(total: number, count: number, query: string): string {
  if (total === 0) return 'No icons are published yet.';
  if (count === 0) return `No icon has a name holding "${query.trim()}".`;
  return count === 1 ? '1 icon' : `${count} icons`;
}

/** The query part of `href`, which a route's `read` takes. */
function iconGalleryQueryOf(href: string): string {
  const start = href.indexOf('?');
  return start === -1 ? '' : href.slice(start);
}

/** How many icons the search leaves, a live region that stays mounted. */
function IconGalleryStatus({ className, ...props }: Omit<ComponentProps<'p'>, 'children'>): ReactNode {
  const { sets, query } = useIconGalleryFamily('IconGalleryStatus');
  const total = sets.reduce((sum, { icons }) => sum + icons.length, 0);
  const count = filterIconSets(sets, query).reduce((sum, { icons }) => sum + icons.length, 0);
  return (
    <p
      data-slot="icon-gallery-status"
      role="status"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    >
      {iconGalleryStatus(total, count, query)}
    </p>
  );
}

/** The search box, in a search landmark named `Icons`, over its children, an `IconGalleryStatus` where it has none. */
function IconGallerySearch({ className, children, ...props }: ComponentProps<'div'>): ReactNode {
  const { search, state, box, onType, onSubmit } = useIconGalleryFamily('IconGallerySearch');
  const searchId = useId();
  return (
    <div
      data-slot="icon-gallery-search"
      role="search"
      aria-label="Icons"
      className={cn('flex flex-col gap-2', className)}
      {...props}
    >
      <form method="get" action={search.build()} onSubmit={onSubmit}>
        <label htmlFor={searchId} className="sr-only">
          Search icons
        </label>
        <Input
          ref={box}
          id={searchId}
          type="search"
          name="q"
          placeholder="Search icons"
          autoComplete="off"
          defaultValue={state.q}
          onChange={(event) => onType(event.target.value)}
        />
        {search.carried(state, { except: ['q'] }).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      </form>
      {children ?? <IconGalleryStatus />}
    </div>
  );
}

interface IconGalleryViewProps extends IconGalleryProps {
  search: IconSearch;
  /** The URL's search, read once the page has hydrated. */
  state: ReturnType<IconSearch['read']>['state'];
}

function IconGalleryView({
  sets,
  usage = iconGalleryUsage,
  nativeOrigin,
  search,
  state,
  className,
  ...props
}: IconGalleryViewProps): ReactNode {
  const box = useRef<HTMLInputElement>(null);
  // The `q` the box last showed or the URL last took from it, so the URL writes the box only when it moved.
  const shown = useRef(state.q);
  // The `q`s this view wrote to the URL that the host has not read back yet, oldest first. A host that
  // reads the URL a beat late hands back an older one of them while the reader types on, and that is the
  // view's own write arriving, not a navigation the box should follow.
  const written = useRef<string[]>([]);
  const [term, setTerm] = useState(state.q);
  const shownTerm = useDeferredValue(term);
  const [picked, setPicked] = useState<string>();
  const [pickCount, setPickCount] = useState(0);

  // Text typed before the page hydrated sits in the box with no change behind it.
  useEffect(() => {
    if (box.current !== null) setTerm(box.current.value);
  }, []);

  // Back, a link or the reader's own submit moved the URL's `q`: the box and the grid follow it.
  useEffect(() => {
    const echo = written.current.indexOf(state.q);
    if (echo !== -1) {
      written.current = written.current.slice(echo + 1);
      return;
    }
    if (shown.current === state.q) return;
    shown.current = state.q;
    if (box.current !== null) box.current.value = state.q;
    setTerm(state.q);
  }, [state.q]);

  // A pause in the typing replaces the URL's entry; only the submit adds one. Both go through the history
  // API rather than the host's router: a search changes nothing the server drew, so the page neither asks
  // the server again nor scrolls to the top, and the host's router reads the entry back as it reads any.
  useEffect(() => {
    const href = search.build(state, { q: term });
    const q = search.read(iconGalleryQueryOf(href)).state.q;
    if (q === shown.current) return;
    const timer = setTimeout(() => {
      shown.current = q;
      written.current.push(q);
      window.history.replaceState(null, '', href);
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [term, search, state]);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const href = search.fromForm(new FormData(event.currentTarget));
    const q = search.read(iconGalleryQueryOf(href)).state.q;
    shown.current = q;
    written.current.push(q);
    setTerm(q);
    window.history.pushState(null, '', href);
  };

  const pick = (name: string): void => {
    setPicked(name);
    setPickCount((count) => count + 1);
  };

  return (
    <IconGalleryProvider
      value={{
        query: shownTerm,
        picked,
        onPick: pick,
        search,
        state,
        box,
        onType: setTerm,
        onSubmit: submit,
        sets,
        usage,
        pickCount,
        nativeOrigin,
      }}
    >
      <div data-slot="icon-gallery" className={cn('flex flex-col gap-6', className)} {...props} />
    </IconGalleryProvider>
  );
}

/**
 * The icons of `sets`. Compose an `IconGallerySearch`, a grid that reads `useIconGallery`, and an
 * `IconGalleryInstall`, which shows the icon the reader picked there. The search is a GET form whose `q` the page's
 * URL holds, so a pasted link opens on the same search; typing narrows the grid at once and replaces the URL's entry
 * at each pause.
 */
function IconGallery(props: IconGalleryProps): ReactNode {
  const host = useHost();
  const pathname = host.usePathname();
  const params = host.useSearchParams();
  const search = useMemo(() => iconSearch(pathname), [pathname]);
  // The page is rendered once at build with no query and no Suspense boundary to fall back to, so the
  // server drew every icon and an empty box; the URL's `q` drawn before hydration ends would not match it.
  // A boundary here would draw the whole grid twice into the page, once as its fallback.
  const { state } = search.read(useHydrated() ? params : '');
  return <IconGalleryView data-slot="icon-gallery" {...props} search={search} state={state} />;
}

export { IconGallery, IconGallerySearch, IconGalleryStatus, IconGalleryInstall, useIconGallery };
