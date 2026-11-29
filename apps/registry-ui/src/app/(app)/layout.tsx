import type { ReactNode } from 'react';

import {
  SiteLayout,
  SiteLayoutFooter,
  SiteLayoutHeader,
  SiteLayoutMain,
} from '@zeroxsolutions/ui/site/components/layout/site-layout';
import { ZuiFooter, ZuiFooterLink } from '@zeroxsolutions/ui/site/components/layout/zui-footer';
import { ZuiHeader } from '@zeroxsolutions/ui/site/components/layout/zui-header';

import { RegistrySearch } from '@/components/navigation/registry-search';
import { docsGroups } from '@/lib/docs-tree';
import { PlatformNavProvider } from '@/providers/platform-nav-provider';

const docs = { web: docsGroups };

export default function AppLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <PlatformNavProvider>
      <SiteLayout>
        <SiteLayoutHeader>
          <ZuiHeader docs={docs}>
            <RegistrySearch docs={docs} />
          </ZuiHeader>
        </SiteLayoutHeader>
        <SiteLayoutMain>{children}</SiteLayoutMain>
        <SiteLayoutFooter>
          <ZuiFooter>
            <ZuiFooterLink href="https://base-ui.com">Base UI</ZuiFooterLink>
          </ZuiFooter>
        </SiteLayoutFooter>
      </SiteLayout>
    </PlatformNavProvider>
  );
}
