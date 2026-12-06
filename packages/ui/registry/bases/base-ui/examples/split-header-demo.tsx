'use client';

import { AnchorIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { ThemeToggle } from '@/registry/bases/base-ui/components/general/theme-toggle';
import {
  SplitHeader,
  SplitHeaderActions,
  SplitHeaderBrand,
  SplitHeaderLabel,
  SplitHeaderNav,
} from '@/registry/bases/base-ui/components/layout/split-header';
import { LinkNav } from '@/registry/bases/base-ui/components/navigation/link-nav';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** The bar of an invented product's site: its name, its sections and the theme switch, whose theme the demo keeps. */
function SplitHeaderDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide' }));
  return (
    <HostProvider host={host}>
      <SplitHeader>
        <SplitHeaderBrand href="/">
          <AnchorIcon aria-hidden />
          <SplitHeaderLabel>Harbor</SplitHeaderLabel>
        </SplitHeaderBrand>
        <SplitHeaderNav>
          <LinkNav
            items={[
              { name: 'Guide', url: '/guide' },
              { name: 'Blog', url: '/blog' },
            ]}
          />
        </SplitHeaderNav>
        <SplitHeaderActions>
          <ThemeToggle />
        </SplitHeaderActions>
      </SplitHeader>
    </HostProvider>
  );
}

export { SplitHeaderDemo };
