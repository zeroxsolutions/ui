'use client';

import { useState, type ReactNode } from 'react';

import { MobileNav } from '@/registry/bases/base-ui/components/navigation/mobile-nav';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';
import { SidebarProvider } from '@/registry/bases/base-ui/ui/sidebar';

/** A button that opens a site's sections in a sheet, which following one closes. */
function MobileNavDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide' }));
  return (
    <HostProvider host={host}>
      <SidebarProvider>
        <MobileNav
          items={[
            { name: 'Guide', url: '/guide' },
            { name: 'API', url: '/guide/api' },
            { name: 'Blog', url: '/blog' },
          ]}
        />
      </SidebarProvider>
    </HostProvider>
  );
}

export { MobileNavDemo };
