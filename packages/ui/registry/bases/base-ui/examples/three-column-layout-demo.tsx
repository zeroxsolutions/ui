'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';

import {
  Article,
  ArticleBody,
  ArticleDescription,
  ArticleHeader,
  ArticleTitle,
} from '@/registry/bases/base-ui/components/layout/article';
import {
  ThreeColumnLayout,
  ThreeColumnLayoutAside,
  ThreeColumnLayoutMain,
  ThreeColumnLayoutSidebar,
} from '@/registry/bases/base-ui/components/layout/three-column-layout';
import { GroupedSidebar } from '@/registry/bases/base-ui/components/navigation/grouped-sidebar';
import { MarkerTableOfContents } from '@/registry/bases/base-ui/components/navigation/marker-table-of-contents';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';
import { SidebarProvider } from '@/registry/bases/base-ui/ui/sidebar';

/**
 * A guide's page between its page list and its headings. The window's width shows each column, so a narrow window
 * shows the page alone. An app's wrapper in each column makes it stay as the page scrolls.
 */
function ThreeColumnLayoutDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/install' }));
  return (
    <HostProvider host={host}>
      <SidebarProvider>
        <ThreeColumnLayout style={{ '--sidebar-width': '11rem' } as CSSProperties}>
          <ThreeColumnLayoutSidebar>
            <GroupedSidebar
              tree={[
                { name: 'Introduction', url: '/guide' },
                { name: 'Install', url: '/guide/install' },
              ]}
            />
          </ThreeColumnLayoutSidebar>
          <ThreeColumnLayoutMain className="lg:px-6">
            <Article>
              <ArticleHeader>
                <ArticleTitle>Install</ArticleTitle>
                <ArticleDescription>Add the client to an app.</ArticleDescription>
              </ArticleHeader>
              <ArticleBody>
                <h2 id="three-column-layout-demo-requirements">Requirements</h2>
                <p>The client needs Node 22 or later.</p>
              </ArticleBody>
            </Article>
          </ThreeColumnLayoutMain>
          <ThreeColumnLayoutAside>
            <MarkerTableOfContents
              items={[{ title: 'Requirements', url: '#three-column-layout-demo-requirements', depth: 2 }]}
            />
          </ThreeColumnLayoutAside>
        </ThreeColumnLayout>
      </SidebarProvider>
    </HostProvider>
  );
}

export { ThreeColumnLayoutDemo };
