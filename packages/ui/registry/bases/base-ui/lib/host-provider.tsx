'use client';

import { type ComponentProps, type ComponentType, createContext, type ReactNode, useContext } from 'react';

/** The theme a page is drawn in, and what a reader's choice of one writes to. */
interface HostTheme {
  /**
   * The theme drawn, a system preference resolved; `undefined` while the host does not know it. Known only in the
   * browser, so a component draws it once the page has hydrated.
   */
  theme: 'light' | 'dark' | undefined;
  /** Draws the page in `theme`, and remembers it where the host remembers one. */
  setTheme(theme: 'light' | 'dark'): void;
}

/**
 * What a block that links or navigates needs from the app that renders it: a link element, the router and the theme. It
 * reads it here because no block may import a framework's router or a theme library.
 */
interface Host {
  /** Renders an anchor to `href`, client-side routed where the host can. */
  Link: ComponentType<ComponentProps<'a'> & { href: string }>;
  /** A hook: the current path, without the query string. */
  usePathname(): string;
  /** A hook: the current query string, read-only. */
  useSearchParams(): URLSearchParams;
  /** Navigates to `href`, adding a history entry. */
  push(href: string): void;
  /** Navigates to `href` in place of the current history entry, leaving the page scrolled where it was. */
  replace(href: string): void;
  /** A hook: the page's theme. */
  useTheme(): HostTheme;
}

const HostContext = createContext<Host | null>(null);

/** Hands `host` to every `useHost` call under `children`. */
function HostProvider({ host, children }: { host: Host; children: ReactNode }): ReactNode {
  return <HostContext.Provider value={host}>{children}</HostContext.Provider>;
}

/** Returns the nearest `HostProvider`'s host; throws `useHost needs a HostProvider` outside one. */
function useHost(): Host {
  const host = useContext(HostContext);
  if (host === null) {
    throw new Error('useHost needs a HostProvider');
  }
  return host;
}

export { HostProvider, useHost };
export type { Host, HostTheme };
