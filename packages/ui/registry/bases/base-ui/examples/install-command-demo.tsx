import type { ReactNode } from 'react';

import { InstallCommand } from '@/registry/bases/base-ui/components/data-display/install-command';

/** The command that adds an invented registry's two items, under a tab per package manager. */
function InstallCommandDemo(): ReactNode {
  return <InstallCommand packages={['@harbor/button', '@harbor/card']} command="add" />;
}

export { InstallCommandDemo };
