import { useLayoutEffect, useSyncExternalStore } from 'react';

import { useHost } from '../../../registry/bases/base-ui/lib/host-provider';
import { useHydrated } from '../../../registry/bases/base-ui/hooks/use-hydrated';
import { DEFAULT_DOCS_PLATFORM } from '../constants/docs-platforms';
import { DEFAULT_NATIVE_ENGINE } from '../constants/native-engines';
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
   * Writes the URL with `next` over the current choice, in place of the history entry, and remembers each field
   * `next` names. Until the page's URL has been read it does nothing, as a tab drawn before hydration does.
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
 * `usePlatformChoice` on the page once the page has hydrated. It reads the search params, so its caller sits
 * under a `Suspense` boundary.
 */
export function usePublishPlatformChoice(): void {
  const host = useHost();
  const pathname = host.usePathname();
  const searchParams = host.useSearchParams();
  // A force-static page is rendered at build with an empty query, so the URL's choice drawn before
  // hydration ends is a text mismatch.
  const fromUrl = useHydrated() ? searchParams : new URLSearchParams();
  const choice = currentPlatformChoice(fromUrl, {
    platform: useRememberedDocsPlatform(),
    engine: useRememberedEngine(),
  });
  const style = useCurrentStyle('web');

  useLayoutEffect(() => {
    publishedChoose = (next) => {
      host.replace(platformChoiceHref(pathname, fromUrl.toString(), { ...choice, ...next }));
      if (next.platform) rememberDocsPlatform(next.platform);
      if (next.engine) rememberEngine(next.engine);
    };
    publish({ ...choice, style });
  });
}
