import { useHost } from '../../../registry/bases/base-ui/lib/host-provider';
import { useHydrated } from '../../../registry/bases/base-ui/hooks/use-hydrated';
import {
  rememberDocsPlatform,
  rememberEngine,
  useRememberedDocsPlatform,
  useRememberedEngine,
} from './use-remembered-choice';
import { currentPlatformChoice, type PlatformChoice, platformChoiceHref } from '../lib/platform-choice';

/** The page's platform choice, and how a tab press changes it. */
export interface PlatformChoiceControl extends PlatformChoice {
  /** Writes the URL with `next` over the current choice, in place of the history entry, and remembers each field `next` names. */
  choose(next: Partial<PlatformChoice>): void;
}

/**
 * The platform and the engine the page's tabs select: the URL's, else the reader's last choice, else the
 * defaults. It is the defaults while the page hydrates, as the server drew it. It reads the search params,
 * so on a statically rendered page its caller sits under a `Suspense` boundary.
 */
export function usePlatformChoice(): PlatformChoiceControl {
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

  function choose(next: Partial<PlatformChoice>): void {
    host.replace(platformChoiceHref(pathname, fromUrl.toString(), { ...choice, ...next }));
    if (next.platform) rememberDocsPlatform(next.platform);
    if (next.engine) rememberEngine(next.engine);
  }

  return { ...choice, choose };
}
