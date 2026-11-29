'use client';

import type { ReactNode } from 'react';

import { SiteDocs } from '@zeroxsolutions/ui/site/components/layout/site-docs';
import { useRememberedEngine } from '@zeroxsolutions/ui/site/hooks/use-remembered-choice';
import type { DocsPageGroup } from '@zeroxsolutions/ui/site/lib/docs-pages';
import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';

interface NativeDocsLayoutPageProps {
  /** The native pages under each engine. */
  groups: Record<NativeEngine, DocsPageGroup[]>;
  /** The docs page beside the sidebar. */
  children: ReactNode;
}

/**
 * The native sidebar beside each native docs page, whose path holds no engine: its component links go to the engine
 * the reader last read.
 */
function NativeDocsLayoutPage({ groups, children }: NativeDocsLayoutPageProps): ReactNode {
  return (
    <div data-slot="native-docs-layout-page" className="grid flex-1 grid-cols-1">
      <SiteDocs groups={groups[useRememberedEngine()]}>{children}</SiteDocs>
    </div>
  );
}

export { NativeDocsLayoutPage };
