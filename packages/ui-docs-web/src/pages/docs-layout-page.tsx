import type { ReactNode } from 'react';

import { SiteDocs } from '@zeroxsolutions/ui/site/components/layout/site-docs';
import type { DocsPageGroup } from '@zeroxsolutions/ui/site/lib/docs-pages';

interface DocsLayoutPageProps {
  /** The web docs' pages, which the sidebar lists. */
  groups: readonly DocsPageGroup[];
  /** The docs page beside the sidebar. */
  children: ReactNode;
}

/** The web docs' sidebar beside each page. */
function DocsLayoutPage({ groups, children }: DocsLayoutPageProps): ReactNode {
  return (
    <div data-slot="docs-layout-page" className="grid flex-1 grid-cols-1">
      <SiteDocs groups={groups}>{children}</SiteDocs>
    </div>
  );
}

export { DocsLayoutPage };
