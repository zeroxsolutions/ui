'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';

import {
  DocsArticle,
  DocsArticleBody,
  DocsArticleDescription,
  DocsArticleHeader,
  DocsArticleTitle,
} from '@/registry/bases/base-ui/components/layout/docs-article';
import {
  DocsLayout,
  DocsLayoutAside,
  DocsLayoutMain,
  DocsLayoutSidebar,
} from '@/registry/bases/base-ui/components/layout/docs-layout';
import { DocsSidebar } from '@/registry/bases/base-ui/components/navigation/docs-sidebar';
import { DocsToc } from '@/registry/bases/base-ui/components/navigation/docs-toc';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';
import { SidebarProvider } from '@/registry/bases/base-ui/ui/sidebar';

/**
 * A guide's page between its page list and its headings. The window's width shows each column, so a narrow window
 * shows the page alone. An app's wrapper in each column makes it stay as the page scrolls.
 */
function DocsLayoutDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/install' }));
  return (
    <HostProvider host={host}>
      <SidebarProvider>
        <DocsLayout style={{ '--sidebar-width': '11rem' } as CSSProperties}>
          <DocsLayoutSidebar>
            <DocsSidebar
              tree={[
                { name: 'Introduction', url: '/guide' },
                { name: 'Install', url: '/guide/install' },
              ]}
            />
          </DocsLayoutSidebar>
          <DocsLayoutMain className="lg:px-6">
            <DocsArticle>
              <DocsArticleHeader>
                <DocsArticleTitle>Install</DocsArticleTitle>
                <DocsArticleDescription>Add the client to an app.</DocsArticleDescription>
              </DocsArticleHeader>
              <DocsArticleBody>
                <h2 id="docs-layout-demo-requirements">Requirements</h2>
                <p>The client needs Node 22 or later.</p>
              </DocsArticleBody>
            </DocsArticle>
          </DocsLayoutMain>
          <DocsLayoutAside>
            <DocsToc items={[{ title: 'Requirements', url: '#docs-layout-demo-requirements', depth: 2 }]} />
          </DocsLayoutAside>
        </DocsLayout>
      </SidebarProvider>
    </HostProvider>
  );
}

export { DocsLayoutDemo };
