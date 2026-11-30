'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';

import {
  GroupedSidebar,
  type GroupedSidebarNode,
} from '@/registry/bases/base-ui/components/navigation/grouped-sidebar';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';
import { SidebarProvider } from '@/registry/bases/base-ui/ui/sidebar';

const GROUPED_SIDEBAR_DEMO_TREE: GroupedSidebarNode[] = [
  { name: 'Introduction', url: '/guide' },
  { name: 'Install', url: '/guide/install' },
  {
    name: 'Records',
    children: [
      { name: 'Write', url: '/guide/records/write' },
      { name: 'Read', url: '/guide/records/read' },
    ],
  },
];

/** A guide's pages and its one folder, the page being read marked. Following a link marks the page it leads to. */
function GroupedSidebarDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/install' }));
  return (
    <HostProvider host={host}>
      <SidebarProvider style={{ '--sidebar-width': '14rem' } as CSSProperties}>
        <div className="h-64">
          <GroupedSidebar tree={GROUPED_SIDEBAR_DEMO_TREE} />
        </div>
      </SidebarProvider>
    </HostProvider>
  );
}

export { GroupedSidebarDemo };
