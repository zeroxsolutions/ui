import type { ComponentProps, ReactNode } from 'react';

import { type Host, HostProvider, type HostTheme } from '../../registry/bases/base-ui/lib/host-provider';

interface TestHostProps {
  /** The path `usePathname` answers; `/` when omitted. */
  pathname?: string;
  /** The query `useSearchParams` answers, without its `?`; empty when omitted. */
  search?: string;
  /** Called with each `push`; a spec passes a mock to read where the component navigated. */
  push?: (href: string) => void;
  /** Called with each `replace`. */
  replace?: (href: string) => void;
  /** The theme `useTheme` answers; `light` when omitted, and no theme known for `null`. */
  theme?: HostTheme['theme'] | null;
  /** Called with each theme a component sets. */
  setTheme?: HostTheme['setTheme'];
  children: ReactNode;
}

// Cancels the click as a client-side router does; jsdom implements no navigation and reports an error for one.
function TestHostLink({ href, onClick, ...props }: ComponentProps<'a'> & { href: string }): ReactNode {
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
      {...props}
    />
  );
}

/**
 * A `HostProvider` for a spec: its link is an anchor that never navigates, and its router answers the path and query
 * given here and hands each navigation to `push` or `replace`, and its theme is the one given here.
 */
function TestHost({
  pathname = '/',
  search = '',
  push = () => {},
  replace = () => {},
  theme = 'light',
  setTheme = () => {},
  children,
}: TestHostProps): ReactNode {
  const host: Host = {
    Link: TestHostLink,
    usePathname: () => pathname,
    useSearchParams: () => new URLSearchParams(search),
    push,
    replace,
    useTheme: () => ({ theme: theme ?? undefined, setTheme }),
  };
  return <HostProvider host={host}>{children}</HostProvider>;
}

export { TestHost };
