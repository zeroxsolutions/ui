import type { ReactNode } from 'react';

import {
  SiteLayout,
  SiteLayoutFooter,
  SiteLayoutHeader,
  SiteLayoutMain,
} from '@zeroxsolutions/ui/site/components/layout/site-layout';
import { ZuiFooter, ZuiFooterLink } from '@zeroxsolutions/ui/site/components/layout/zui-footer';
import { ZuiHeader } from '@zeroxsolutions/ui/site/components/layout/zui-header';

import { NativeSearch } from '@/components/navigation/native-search';
import { nativePageGroups } from '@/lib/native-source';
import { NativeNavProvider } from '@/providers/native-nav-provider';

export default function NativeLayout({ children }: { children: ReactNode }): ReactNode {
  const docs = { native: { nativewind: nativePageGroups('nativewind'), uniwind: nativePageGroups('uniwind') } };
  return (
    <NativeNavProvider>
      <SiteLayout>
        <SiteLayoutHeader>
          <ZuiHeader docs={docs}>
            <NativeSearch docs={docs} />
          </ZuiHeader>
        </SiteLayoutHeader>
        <SiteLayoutMain>{children}</SiteLayoutMain>
        <SiteLayoutFooter>
          <ZuiFooter>
            <ZuiFooterLink href="https://www.npmjs.com/org/rn-primitives">rn-primitives</ZuiFooterLink>, styled with{' '}
            <ZuiFooterLink href="https://www.nativewind.dev">NativeWind</ZuiFooterLink> or{' '}
            <ZuiFooterLink href="https://uniwind.dev">Uniwind</ZuiFooterLink>
          </ZuiFooter>
        </SiteLayoutFooter>
      </SiteLayout>
    </NativeNavProvider>
  );
}
