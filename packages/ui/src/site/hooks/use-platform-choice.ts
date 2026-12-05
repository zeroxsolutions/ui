import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';

import { useHost } from '../../../registry/bases/base-ui/lib/host-provider';
import { useHydrated } from '../../../registry/bases/base-ui/hooks/use-hydrated';
import { DEFAULT_DOCS_PLATFORM, DOCS_PLATFORMS } from '../constants/docs-platforms';
import { DEFAULT_NATIVE_ENGINE, NATIVE_ENGINES } from '../constants/native-engines';
import { DEFAULT_PLATFORM_STYLE } from '../constants/platform-styles';
import { useCurrentStyle } from './use-current-style';
import {
  rememberDocsPlatform,
  rememberEngine,
  useRememberedDocsPlatform,
  useRememberedEngine,
} from './use-remembered-choice';
import { currentPlatformChoice, type PlatformChoice, platformChoiceHref } from '../lib/platform-choice';
import type { PlatformStyle } from '../types/platform';

/** What the page's tabs and native install draw: the platform, the engine, and the web style the page shows. */
export interface PageChoice extends PlatformChoice {
  style: PlatformStyle<'web'>;
}

/** The page's choice, and how a tab press changes it. */
export interface PlatformChoiceControl extends PageChoice {
  /**
   * Moves every tab set on the page to `next` over the current choice, writes the URL with it in place of the history
   * entry, and remembers each field `next` names. The hash is kept unless the heading it names ends up in a hidden tab,
   * where a reload would open that tab again over the choice the URL names. Until the page's URL has been read it does nothing, as a tab drawn before
   * hydration does.
   */
  choose(next: Partial<PlatformChoice>): void;
}

/** What the server draws, and what every reader draws until the page's URL has been read. */
const DEFAULT_CHOICE: PageChoice = {
  platform: DEFAULT_DOCS_PLATFORM,
  engine: DEFAULT_NATIVE_ENGINE,
  style: DEFAULT_PLATFORM_STYLE.web,
};

// One choice per page: every tab set, and every native install, on it reads the same one. It is written
// by `usePublishPlatformChoice`, which only a component under a `Suspense` boundary of its own calls, since
// reading the search params suspends a statically rendered page; the readers sit outside that boundary,
// so their content is drawn once, not once as a fallback and again as the resolved copy.
let published: PageChoice = DEFAULT_CHOICE;
let publishedChoose: PlatformChoiceControl['choose'] = () => undefined;
// The queries `choose` wrote that the host has not read back yet, oldest first. A router whose navigation is a
// transition reads the URL a beat after the press, so a second press before then starts from the first one's query,
// not from the older one the page still reads. A move to a query it does not hold is another navigation's, which
// clears it, as does the page's own reading of the last one.
let unread: string[] = [];
let lastRead: string | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(next: PageChoice): void {
  if (next.platform === published.platform && next.engine === published.engine && next.style === published.style) {
    return;
  }
  published = next;
  for (const listener of listeners) listener();
}

/**
 * The page's choice: the URL's, else the reader's last choice, else the defaults, once a
 * `PlatformChoiceFromUrl` on the page has read it; the defaults on the server and while the page hydrates,
 * as the server drew them. It reads no search params itself, so its caller needs no `Suspense` boundary.
 */
export function usePlatformChoice(): PlatformChoiceControl {
  const choice = useSyncExternalStore(
    subscribe,
    () => published,
    () => DEFAULT_CHOICE,
  );
  return { ...choice, choose: (next) => publishedChoose(next) };
}

/**
 * Reads the page's choice from the URL, the reader's last choice and the style picker, and gives it to every
 * `usePlatformChoice` on the page once the page has hydrated. From then on, a hash naming a heading in a hidden tab
 * opens that tab and scrolls to the heading, on load and on each hash change. It reads the search params, so its
 * caller sits under a `Suspense` boundary.
 */
export function usePublishPlatformChoice(): void {
  const host = useHost();
  const pathname = host.usePathname();
  const searchParams = host.useSearchParams();
  const hydrated = useHydrated();
  // A force-static page is rendered at build with an empty query, so the URL's choice drawn before
  // hydration ends is a text mismatch.
  const fromUrl = hydrated ? searchParams : new URLSearchParams();
  const remembered: PlatformChoice = { platform: useRememberedDocsPlatform(), engine: useRememberedEngine() };
  const choice = currentPlatformChoice(fromUrl, remembered);
  const style = useCurrentStyle('web');

  useLayoutEffect(() => {
    const query = fromUrl.toString();
    if (query !== lastRead) {
      lastRead = query;
      const read = unread.indexOf(query);
      unread = read === -1 ? [] : unread.slice(read + 1);
    }
    publishedChoose = (next) => {
      const search = unread.at(-1) ?? fromUrl.toString();
      const chosen = { ...currentPlatformChoice(new URLSearchParams(search), remembered), ...next };
      const href = platformChoiceHref(pathname, search, chosen);
      unread.push(new URL(href, window.location.origin).searchParams.toString());
      host.replace(`${href}${hashShownUnder(chosen) ? window.location.hash : ''}`);
      if (next.platform) rememberDocsPlatform(next.platform);
      if (next.engine) rememberEngine(next.engine);
      publish({ ...chosen, style });
    };
    // Until the host reads back the last query `choose` wrote, the URL still names the choice before the press.
    publish(unread.length === 0 ? { ...choice, style } : { ...published, style });
  });

  // Only once hydrated has the layout effect above given `choose` the URL's own query, which a tab opened
  // for the hash keeps.
  useEffect(() => (hydrated ? readHashFromNowOn() : undefined), [hydrated]);
}

/** A tab panel of either family, which names the value it shows for. */
const TAB_PANEL = '[data-slot="platform-tabs-content"], [data-slot="engine-tabs-content"]';

/** How long a heading in a tab just chosen is waited on to show, past which the page is left where it is. */
const REVEAL_MS = 5000;

// Every reader on the page answers the same hash, so the first to mount listens for all of them.
let hashReaders = 0;

/** Opens the hash's heading's tabs now and on each later hash change, until the returned function is called. */
function readHashFromNowOn(): () => void {
  hashReaders += 1;
  if (hashReaders === 1) {
    window.addEventListener('hashchange', openTabsOfHash);
    openTabsOfHash();
  }
  return () => {
    hashReaders -= 1;
    if (hashReaders === 0) window.removeEventListener('hashchange', openTabsOfHash);
  };
}

/**
 * Where the URL's hash names a heading inside a tab panel that is hidden, chooses every tab that holds it and scrolls
 * it into view once it shows. A browser does not scroll to a hidden element, on load or on a link's press.
 */
function openTabsOfHash(): void {
  const target = targetOfHash();
  if (target === null || target.closest('[hidden]') === null) return;
  const next: Partial<PlatformChoice> = {};
  for (const panel of panelsAround(target)) {
    const platformOfPanel = panel.getAttribute('data-platform');
    const engineOfPanel = panel.getAttribute('data-engine');
    const platform = DOCS_PLATFORMS.find((option) => option === platformOfPanel);
    const engine = NATIVE_ENGINES.find((option) => option === engineOfPanel);
    if (platform) next.platform ??= platform;
    if (engine) next.engine ??= engine;
  }
  if (next.platform === undefined && next.engine === undefined) return;
  publishedChoose(next);
  revealWhenShown(target, performance.now() + REVEAL_MS);
}

/** The element the URL's hash names, or `null` where it names none or is no valid escape, such as `#%`. */
function targetOfHash(): HTMLElement | null {
  const raw = window.location.hash.slice(1);
  if (raw === '') return null;
  let id: string;
  try {
    id = decodeURIComponent(raw);
  } catch {
    id = raw;
  }
  return document.getElementById(id);
}

/** Every tab panel of either family that holds `target`, innermost first. */
function panelsAround(target: Element): Element[] {
  const panels: Element[] = [];
  for (let panel = target.closest(TAB_PANEL); panel !== null; panel = panel.parentElement?.closest(TAB_PANEL) ?? null) {
    panels.push(panel);
  }
  return panels;
}

/**
 * Whether the hash's heading shows under `choice`: each panel around it is the one its set selects, which is the
 * panel for the choice, or the set's first where it holds none for the choice. A hash naming nothing counts as shown.
 */
function hashShownUnder(choice: PlatformChoice): boolean {
  const target = targetOfHash();
  if (target === null) return true;
  return panelsAround(target).every((panel) => {
    const field = panel.hasAttribute('data-platform') ? 'platform' : 'engine';
    const value = (each: Element): string | null => each.getAttribute(`data-${field}`);
    const set = [...(panel.parentElement?.children ?? [])].filter((each) => each.matches(TAB_PANEL) && value(each));
    const selected = set.find((each) => value(each) === choice[field]) ?? set[0];
    return selected === panel;
  });
}

function revealWhenShown(target: Element, until: number): void {
  if (target.closest('[hidden]') === null) target.scrollIntoView();
  else if (performance.now() < until) requestAnimationFrame(() => revealWhenShown(target, until));
}
