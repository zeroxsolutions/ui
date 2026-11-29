import type { ReactNode } from 'react';

import {
  SiteLayout,
  SiteLayoutFooter,
  SiteLayoutHeader,
  SiteLayoutMain,
} from '@zeroxsolutions/ui/site/components/layout/site-layout';
import { ZuiFooter, ZuiFooterLink } from '@zeroxsolutions/ui/site/components/layout/zui-footer';
import { ZuiHeader } from '@zeroxsolutions/ui/site/components/layout/zui-header';
import { SiteDocs } from '@zeroxsolutions/ui/site/components/layout/site-docs';
import { docsPageGroups } from '@zeroxsolutions/ui/site/lib/docs-pages';

import { EditorSearch } from '@/components/navigation/editor-search';
import { sidebarTree } from '@/lib/source';
import { EditorNavProvider } from '@/providers/editor-nav-provider';

export default function EditorDocsLayout({ children }: { children: ReactNode }): ReactNode {
  const groups = docsPageGroups(sidebarTree());
  const docs = { web: groups };
  return (
    <EditorNavProvider>
      <SiteLayout>
        <SiteLayoutHeader>
          <ZuiHeader docs={docs}>
            <EditorSearch docs={docs} />
          </ZuiHeader>
        </SiteLayoutHeader>
        <SiteLayoutMain>
          <div className="grid flex-1 grid-cols-1">
            <SiteDocs groups={groups}>{children}</SiteDocs>
          </div>
        </SiteLayoutMain>
        <SiteLayoutFooter>
          <ZuiFooter>
            <ZuiFooterLink href="https://base-ui.com">Base UI</ZuiFooterLink>
          </ZuiFooter>
        </SiteLayoutFooter>
      </SiteLayout>
    </EditorNavProvider>
  );
}
