'use client';

import { useState, type ReactNode } from 'react';

import { DocsPager } from '@/registry/bases/base-ui/components/navigation/docs-pager';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** The pages on each side of the one being read, as names at a page's foot and as arrows beside its title. */
function DocsPagerDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/connect' }));
  const neighbours = {
    previous: { name: 'Install', url: '/guide/install' },
    next: { name: 'Deploy', url: '/guide/deploy' },
  };
  return (
    <HostProvider host={host}>
      <div className="flex w-full max-w-md flex-col items-end gap-8">
        <DocsPager variant="icon" aria-label="Neighbouring pages" {...neighbours} />
        <DocsPager {...neighbours} />
      </div>
    </HostProvider>
  );
}

export { DocsPagerDemo };
