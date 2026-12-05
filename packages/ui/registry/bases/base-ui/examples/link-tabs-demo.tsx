'use client';

import { useState, type ReactNode } from 'react';

import { LinkTabs, LinkTabsItem } from '@/registry/bases/base-ui/components/navigation/link-tabs';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

/** A page under each of its platforms, on a filled track, and under each of its versions, underlined. */
function LinkTabsDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/web/v2' }));
  return (
    <HostProvider host={host}>
      <div className="flex flex-col items-center gap-6">
        <LinkTabs aria-label="Platform">
          <LinkTabsItem href="/web/v2">Web</LinkTabsItem>
          <LinkTabsItem href="/mobile/v2">Mobile</LinkTabsItem>
        </LinkTabs>
        <LinkTabs aria-label="Version" variant="line">
          <LinkTabsItem href="/web/v1">v1</LinkTabsItem>
          <LinkTabsItem href="/web/v2">v2</LinkTabsItem>
        </LinkTabs>
      </div>
    </HostProvider>
  );
}

export { LinkTabsDemo };
