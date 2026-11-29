// @vitest-environment node
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { useNextHost } from './next-host';

// Next's router and link exist only inside a Next app.
vi.mock('next/link', () => ({ __esModule: true, default: 'a' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => undefined, replace: () => undefined }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

/** The theme the host answers. */
function HostThemeName(): ReactNode {
  return useNextHost().useTheme().theme ?? 'unknown';
}

describe('useNextHost', () => {
  it('answers the theme a page forces, which is the one it is drawn in', () => {
    const page = renderToString(
      <ThemeProvider attribute="class" forcedTheme="dark">
        <HostThemeName />
      </ThemeProvider>,
    );

    expect(page).toMatch(/dark$/);
  });
});
