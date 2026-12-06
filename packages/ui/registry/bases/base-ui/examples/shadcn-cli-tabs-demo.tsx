import type { ReactNode } from 'react';

import { ShadcnCliTabs } from '@/registry/bases/base-ui/components/data-display/shadcn-cli-tabs';

/** The command that adds an invented registry's two items, under a tab per package manager. */
function ShadcnCliTabsDemo(): ReactNode {
  return <ShadcnCliTabs packages={['@harbor/button', '@harbor/card']} command="add" />;
}

export { ShadcnCliTabsDemo };
