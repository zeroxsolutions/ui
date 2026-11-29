'use client';

import { useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';

import type { Host } from '@/registry/bases/base-ui/lib/host-provider';

interface MemoryHostOptions {
  /** The address it starts at, a path with its query; `/` when omitted. */
  href?: string;
  /** The theme it starts in; `light` when omitted. */
  theme?: 'light' | 'dark';
}

/**
 * A host that keeps its address and its theme to itself, for docs blocks drawn inside a page that is not theirs, such
 * as a demo. Following a link changes the path `usePathname` answers and leaves the page where it is. Build one per
 * mount, in state, so that two requests a server renders share none.
 * @example
 * const [host] = useState(() => createMemoryHost({ href: '/guide' }));
 */
function createMemoryHost({ href = '/', theme = 'light' }: MemoryHostOptions = {}): Host {
  const initial = { url: new URL(href, 'https://memory.invalid'), theme };
  let current = initial;
  const listeners = new Set<() => void>();

  function set(next: Partial<typeof initial>): void {
    current = { ...current, ...next };
    for (const listener of listeners) listener();
  }

  function go(to: string): void {
    set({ url: new URL(to, current.url) });
  }

  function useCurrent(): typeof initial {
    return useSyncExternalStore(
      (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      () => current,
      () => initial,
    );
  }

  // A fragment of the page around it, so neither a crawler nor a middle click finds an address nothing serves.
  function MemoryHostLink({ href: to, onClick, ...props }: ComponentProps<'a'> & { href: string }): ReactNode {
    return (
      <a
        {...props}
        href={to.startsWith('#') ? to : `#${to}`}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || to.startsWith('#')) return;
          event.preventDefault();
          go(to);
        }}
      />
    );
  }

  return {
    Link: MemoryHostLink,
    usePathname: () => useCurrent().url.pathname,
    useSearchParams: () => new URLSearchParams(useCurrent().url.search),
    push: go,
    replace: go,
    useTheme: () => ({ theme: useCurrent().theme, setTheme: (next) => set({ theme: next }) }),
  };
}

export { createMemoryHost };
