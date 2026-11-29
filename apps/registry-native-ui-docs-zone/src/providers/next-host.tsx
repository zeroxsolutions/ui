'use client';

import type { Host, HostTheme } from '@zeroxsolutions/ui/host';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useMemo } from 'react';

/** The theme `next-themes` draws the page in, which any name but its two resolves to none of. */
function useNextTheme(): HostTheme {
  const { resolvedTheme, setTheme } = useTheme();
  return { theme: resolvedTheme === 'light' || resolvedTheme === 'dark' ? resolvedTheme : undefined, setTheme };
}

/**
 * Builds the `Host` the site components read from Next's link and router and from `next-themes`. The router is
 * memoised so `push` and `replace` keep their identity between renders.
 */
function useNextHost(): Host {
  const router = useRouter();
  return useMemo(
    () => ({
      Link,
      usePathname: () => usePathname(),
      useSearchParams: () => new URLSearchParams(useSearchParams().toString()),
      push: (href) => router.push(href),
      replace: (href) => router.replace(href),
      useTheme: useNextTheme,
    }),
    [router],
  );
}

export { useNextHost };
