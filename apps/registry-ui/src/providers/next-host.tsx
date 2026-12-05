'use client';

import type { Host, HostTheme } from '@zeroxsolutions/ui/host';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import { type ComponentProps, type ReactNode, useMemo } from 'react';

import { inEditorZone } from '@/lib/editor-nav';

/**
 * Next's link for a page of this app, and a plain anchor for a page of the editor zone: Next's link
 * prefetches and soft-navigates, and this app has no page at the editor zone's paths, so a link there
 * loads the whole document, in the same tab.
 */
function NextHostLink({ href, ...props }: ComponentProps<'a'> & { href: string }): ReactNode {
  return inEditorZone(href) ? <a href={href} {...props} /> : <Link href={href} {...props} />;
}

/** The theme `next-themes` draws the page in, one the page forces included; any name but its two is none. */
function useNextTheme(): HostTheme {
  const { forcedTheme, resolvedTheme, setTheme } = useTheme();
  const theme = forcedTheme ?? resolvedTheme;
  return { theme: theme === 'light' || theme === 'dark' ? theme : undefined, setTheme };
}

/**
 * Builds the `Host` the site components read from Next's link and router and from `next-themes`. The router is
 * memoised so `push` and `replace` keep their identity between renders; a path in the editor zone is a full load.
 */
function useNextHost(): Host {
  const router = useRouter();
  return useMemo(
    () => ({
      Link: NextHostLink,
      usePathname: () => usePathname(),
      useSearchParams: () => new URLSearchParams(useSearchParams().toString()),
      push: (href) => (inEditorZone(href) ? window.location.assign(href) : router.push(href)),
      replace: (href) => {
        if (inEditorZone(href)) {
          window.location.replace(href);
        } else if (new URL(href, window.location.href).pathname === window.location.pathname) {
          // Next reads a URL written through the history API back into `useSearchParams` with no request. A
          // `router.replace` fetches the page again, and where that answer does not match the page's tree, Next
          // retries the navigation with its default scroll and moves the page to the top.
          window.history.replaceState(null, '', href);
        } else {
          router.replace(href, { scroll: false });
        }
      },
      useTheme: useNextTheme,
    }),
    [router],
  );
}

export { useNextHost };
