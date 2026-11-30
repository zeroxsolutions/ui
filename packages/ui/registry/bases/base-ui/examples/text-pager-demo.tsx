'use client';

import { useState, type ReactNode } from 'react';

import { TextPager } from '@/registry/bases/base-ui/components/navigation/text-pager';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** The pages on each side of the one being read, as names at a page's foot. */
function TextPagerDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/connect' }));
  const neighbours = {
    previous: { name: 'Install', url: '/guide/install' },
    next: { name: 'Deploy', url: '/guide/deploy' },
  };
  return (
    <HostProvider host={host}>
      <div className="w-full max-w-md">
        <TextPager {...neighbours} />
      </div>
    </HostProvider>
  );
}

export { TextPagerDemo };
