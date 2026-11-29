import type { ReactNode } from 'react';

import {
  SiteHeader,
  SiteHeaderActions,
  SiteHeaderNav,
} from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/site-header';
import { SiteFooter } from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/site-footer';
import { ModeSwitcher } from '@zeroxsolutions/ui/registry/bases/base-ui/components/general/mode-switcher';
import { Separator } from '@zeroxsolutions/ui/registry/bases/base-ui/ui/separator';
import { SiteLogo } from '@zeroxsolutions/ui/site/components/general/site-logo';
import { SiteLayout } from '@zeroxsolutions/ui/site/components/layout/site-layout';
import { PlatformSwitch } from '@zeroxsolutions/ui/site/components/navigation/platform-switch';
import { SiteHomeLink } from '@zeroxsolutions/ui/site/components/navigation/site-home-link';
import { SiteMainNav } from '@zeroxsolutions/ui/site/components/navigation/site-main-nav';
import { SiteMobileNav } from '@zeroxsolutions/ui/site/components/navigation/site-mobile-nav';
import { StylePicker } from '@zeroxsolutions/ui/site/components/navigation/style-picker';

import { NativeSearch } from '@/components/navigation/native-search';
import { nativePageGroups } from '@/lib/native-source';
import { NativeNavProvider } from '@/providers/native-nav-provider';

export default function NativeLayout({ children }: { children: ReactNode }): ReactNode {
  const docs = { native: { nativewind: nativePageGroups('nativewind'), uniwind: nativePageGroups('uniwind') } };
  return (
    <NativeNavProvider>
      <SiteLayout>
        {/* Named so its own snapshot always paints over the column's rather than under it, in case a content
            difference moves the column's box into the header's screen position. */}
        <div className="sticky top-0 z-50 [view-transition-name:site-header]">
          <SiteHeader>
            <SiteHomeLink>
              <SiteLogo />
              ZUI
            </SiteHomeLink>
            <div className="lg:hidden">
              <SiteMobileNav docs={docs} />
            </div>
            <SiteHeaderNav className="hidden lg:flex">
              <SiteMainNav />
            </SiteHeaderNav>
            <SiteHeaderActions>
              <PlatformSwitch />
              <div className="hidden md:block">
                <StylePicker platform="native" />
              </div>
              {/* It gives up its width before the header overflows, as a style's wider type leaves less of it. */}
              <div className="w-10 min-w-10 md:w-48 xl:w-64">
                <NativeSearch docs={docs} />
              </div>
              <div className="hidden self-stretch lg:flex">
                <Separator orientation="vertical" />
              </div>
              <ModeSwitcher />
            </SiteHeaderActions>
          </SiteHeader>
        </div>
        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
        {/* A docs page has none, as upstream's has none. */}
        <div className="group-has-[.group\/site-page]/body:hidden">
          <SiteFooter>
            Composed from{' '}
            <a href="https://ui.shadcn.com" target="_blank" rel="noreferrer">
              shadcn/ui
            </a>{' '}
            primitives on{' '}
            <a href="https://www.npmjs.com/org/rn-primitives" target="_blank" rel="noreferrer">
              rn-primitives
            </a>
            , styled with{' '}
            <a href="https://www.nativewind.dev" target="_blank" rel="noreferrer">
              NativeWind
            </a>{' '}
            or{' '}
            <a href="https://uniwind.dev" target="_blank" rel="noreferrer">
              Uniwind
            </a>
            .
          </SiteFooter>
        </div>
      </SiteLayout>
    </NativeNavProvider>
  );
}
