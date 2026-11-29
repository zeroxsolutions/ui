import type { ReactNode } from 'react';

import {
  DocsLayout,
  DocsLayoutMain,
  DocsLayoutSidebar,
} from '../../../../registry/bases/base-ui/components/layout/docs-layout';
import type { DocsPageGroup } from '../../lib/docs-pages';
import { SiteSidebar } from '../navigation/site-sidebar';

interface SiteDocsProps {
  /** The docs' pages, which the sidebar lists. */
  groups: readonly DocsPageGroup[];
  /** The page beside the sidebar. */
  children: ReactNode;
}

/** The docs' two columns: the sidebar, sticky under the header and as tall as the window below it, then the page. */
function SiteDocs({ groups, children }: SiteDocsProps): ReactNode {
  return (
    <div data-slot="site-docs" className="mx-auto flex w-full flex-1 flex-col px-2">
      <DocsLayout className="flex-1">
        <DocsLayoutSidebar>
          <div className="site-rail flex">
            <SiteSidebar groups={groups} />
          </div>
        </DocsLayoutSidebar>
        <DocsLayoutMain className="flex flex-col">{children}</DocsLayoutMain>
      </DocsLayout>
    </div>
  );
}

export { SiteDocs };
