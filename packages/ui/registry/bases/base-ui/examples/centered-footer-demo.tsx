import type { ReactNode } from 'react';

import { CenteredFooter } from '@/registry/bases/base-ui/components/layout/centered-footer';

/** The strip at the foot of an invented product's site, with a link in its line. */
function CenteredFooterDemo(): ReactNode {
  return (
    <CenteredFooter>
      Harbor is built in the open. Read the <a href="#centered-footer-demo">license</a>.
    </CenteredFooter>
  );
}

export { CenteredFooterDemo };
