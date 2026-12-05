'use client';

import type { Host, HostTheme } from '@zeroxsolutions/ui/host';
import { replaceAddress } from '@zeroxsolutions/ui/site/lib/replace-address';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import { type ComponentProps, type ReactNode, useMemo } from 'react';

import { inZone } from '@/lib/editor-nav';

/**
 * Next's link for a page of this zone, and a plain anchor for any other: Next's link prefetches and
 * soft-navigates, and this app has no page at another zone's path, so the site components' links into
 * registry-ui's docs, header and home load the whole document.
 */
function NextHostLink({ href, ...props }: ComponentProps<'a'> & { href: string }): ReactNode {
  return inZone(href) ? <Link href={href} {...props} /> : <a href={href} {...props} />;
}

/** The theme `next-themes` draws the page in, one the page forces included; any name but its two is none. */
function useNextTheme(): HostTheme {
  const { forcedTheme, resolvedTheme, setTheme } = useTheme();
  const theme = forcedTheme ?? resolvedTheme;
  return { theme: theme === 'light' || theme === 'dark' ? theme : undefined, setTheme };
}

/**
 * Builds the `Host` the site components read from Next's link and router and from `next-themes`. The router is
 * memoised so `push` and `replace` keep their identity between renders; a path outside this zone is a full load.
 */
function useNextHost(): Host {
  const router = useRouter();
  return useMemo(
    () => ({
      Link: NextHostLink,
      usePathname: () => usePathname(),
      useSearchParams: () => new URLSearchParams(useSearchParams().toString()),
      push: (href) => (inZone(href) ? router.push(href) : window.location.assign(href)),
      replace: (href) =>
        inZone(href)
          ? replaceAddress(href, (to) => router.replace(to, { scroll: false }))
          : window.location.replace(href),
      useTheme: useNextTheme,
    }),
    [router],
  );
}

export { useNextHost };
