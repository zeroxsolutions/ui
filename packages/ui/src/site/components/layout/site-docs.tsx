import type { ReactNode } from 'react';

import {
  ThreeColumnLayout,
  ThreeColumnLayoutMain,
  ThreeColumnLayoutSidebar,
} from '../../../../registry/bases/base-ui/components/layout/three-column-layout';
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
    <div data-slot="site-docs" className="grid grid-cols-1 px-2">
      <ThreeColumnLayout>
        <ThreeColumnLayoutSidebar>
          <div className="site-rail flex">
            <SiteSidebar groups={groups} />
          </div>
        </ThreeColumnLayoutSidebar>
        <ThreeColumnLayoutMain className="grid grid-cols-1">{children}</ThreeColumnLayoutMain>
      </ThreeColumnLayout>
    </div>
  );
}

export { SiteDocs };
