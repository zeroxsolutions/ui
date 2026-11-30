'use client';

import { useState, type ReactNode } from 'react';

import { ThemeToggle } from '@/registry/bases/base-ui/components/general/theme-toggle';
import { HostProvider, useHost } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** The theme the demo's own host holds; an app's host draws the page in it. */
function ThemeToggleDemoTheme(): ReactNode {
  return <p className="text-muted-foreground text-sm">Theme: {useHost().useTheme().theme}</p>;
}

/** The theme switch over a host of the demo's own, so the page around it keeps its theme. */
function ThemeToggleDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost());
  return (
    <HostProvider host={host}>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <ThemeToggleDemoTheme />
      </div>
    </HostProvider>
  );
}

export { ThemeToggleDemo };
