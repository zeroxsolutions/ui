import type { ReactNode } from 'react';

import { SiteFooter } from '@/registry/bases/base-ui/components/layout/site-footer';

/** The strip at the foot of an invented product's site, with a link in its line. */
function SiteFooterDemo(): ReactNode {
  return (
    <SiteFooter>
      Harbor is built in the open. Read the <a href="#site-footer-demo">license</a>.
    </SiteFooter>
  );
}

export { SiteFooterDemo };
