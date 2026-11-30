'use client';

import { AnchorIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { ModeSwitcher } from '@/registry/bases/base-ui/components/general/mode-switcher';
import {
  SplitHeader,
  SplitHeaderActions,
  SplitHeaderBrand,
  SplitHeaderNav,
} from '@/registry/bases/base-ui/components/layout/split-header';
import { MainNav } from '@/registry/bases/base-ui/components/navigation/main-nav';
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
          Harbor
        </SplitHeaderBrand>
        <SplitHeaderNav>
          <MainNav
            items={[
              { name: 'Guide', url: '/guide' },
              { name: 'Blog', url: '/blog' },
            ]}
          />
        </SplitHeaderNav>
        <SplitHeaderActions>
          <ModeSwitcher />
        </SplitHeaderActions>
      </SplitHeader>
    </HostProvider>
  );
}

export { SplitHeaderDemo };
