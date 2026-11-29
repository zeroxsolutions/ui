'use client';

import { useState, type ReactNode } from 'react';

import { MainNav } from '@/registry/bases/base-ui/components/navigation/main-nav';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** A site's sections, on a page under the API's. Following a link marks the section it leads to. */
function MainNavDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/api/client' }));
  return (
    <HostProvider host={host}>
      <MainNav
        items={[
          { name: 'Guide', url: '/guide' },
          { name: 'API', url: '/guide/api' },
          { name: 'Blog', url: '/blog' },
        ]}
      />
    </HostProvider>
  );
}

export { MainNavDemo };
