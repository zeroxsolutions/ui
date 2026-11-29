import type { ReactNode } from 'react';

import { SiteDocs } from '@zeroxsolutions/ui/site/components/layout/site-docs';
import type { DocsPageGroup } from '@zeroxsolutions/ui/site/lib/docs-pages';

interface NativeComponentsLayoutPageProps {
  /** The native pages under the page's engine, which the sidebar lists. */
  groups: readonly DocsPageGroup[];
  /** The component page beside the sidebar. */
  children: ReactNode;
}

/** The native sidebar beside each component page, its component links under the page's engine. */
function NativeComponentsLayoutPage({ groups, children }: NativeComponentsLayoutPageProps): ReactNode {
  return <SiteDocs groups={groups}>{children}</SiteDocs>;
}

export { NativeComponentsLayoutPage };
