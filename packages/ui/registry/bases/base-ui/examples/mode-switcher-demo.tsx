'use client';

import { useState, type ReactNode } from 'react';

import { ModeSwitcher } from '@/registry/bases/base-ui/components/general/mode-switcher';
import { HostProvider, useHost } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** The theme the demo's own host holds; an app's host draws the page in it. */
function ModeSwitcherDemoTheme(): ReactNode {
  return <p className="text-muted-foreground text-sm">Theme: {useHost().useTheme().theme}</p>;
}

/** The theme switch over a host of the demo's own, so the page around it keeps its theme. */
function ModeSwitcherDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost());
  return (
    <HostProvider host={host}>
      <div className="flex items-center gap-2">
        <ModeSwitcher />
        <ModeSwitcherDemoTheme />
      </div>
    </HostProvider>
  );
}

export { ModeSwitcherDemo };
