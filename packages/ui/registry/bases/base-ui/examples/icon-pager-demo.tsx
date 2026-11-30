'use client';

import { useState, type ReactNode } from 'react';

import { IconPager } from '@/registry/bases/base-ui/components/navigation/icon-pager';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** The pages on each side of the one being read, as arrows beside its title. */
function IconPagerDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/connect' }));
  const neighbours = {
    previous: { name: 'Install', url: '/guide/install' },
    next: { name: 'Deploy', url: '/guide/deploy' },
  };
  return (
    <HostProvider host={host}>
      <IconPager {...neighbours} />
    </HostProvider>
  );
}

export { IconPagerDemo };
