'use client';

import type { ComponentProps, ReactNode } from 'react';

import { ModeSwitcher } from '../../../../registry/bases/base-ui/components/general/mode-switcher';
import {
  SplitHeader,
  SplitHeaderActions,
  SplitHeaderNav,
} from '../../../../registry/bases/base-ui/components/layout/split-header';
import { Separator } from '../../../../registry/bases/base-ui/ui/separator';
import { useSiteSections, type SiteDocsPages } from '../../hooks/use-site-sections';
import { SiteLabel } from '../general/site-label';
import { SiteLogo } from '../general/site-logo';
import { PlatformSwitch } from '../navigation/platform-switch';
import { SiteHomeLink } from '../navigation/site-home-link';
import { SiteMainNav } from '../navigation/site-main-nav';
import { SiteMobileNav } from '../navigation/site-mobile-nav';
import { StylePicker } from '../navigation/style-picker';

interface ZuiHeaderProps extends ComponentProps<typeof SplitHeader> {
  /** The docs the app serves, which the phone's menu lists. */
  docs: SiteDocsPages;
}

/**
 * The header of every zui docs site. Its children are the app's search, drawn in a slot of the header's width. Reads
 * the host, a `SiteNavProvider` and the page's `SidebarProvider`.
 */
function ZuiHeader({ docs, children, ...props }: ZuiHeaderProps): ReactNode {
  const { platform } = useSiteSections();
  return (
    <SplitHeader data-slot="zui-header" {...props}>
      {/* On a phone the menu's word gives way first, then the name's, then the platforms' padding. The factors are so
          far apart because a word gives way whole at the first fraction of a pixel it lacks. */}
      <SiteHomeLink className="max-sm:min-w-9 max-sm:shrink-9">
        <SiteLogo />
        <SiteLabel>ZUI</SiteLabel>
      </SiteHomeLink>
      <div className="max-sm:min-w-13 max-sm:shrink-99999 lg:hidden">
        <SiteMobileNav docs={docs} />
      </div>
      <div className="hidden lg:block">
        <SplitHeaderNav>
          <SiteMainNav />
        </SplitHeaderNav>
      </div>
      <SplitHeaderActions>
        <PlatformSwitch className="max-sm:min-w-0 max-sm:*:data-[slot=link-tabs-list]:min-w-0" />
        <div className="hidden md:block">
          <StylePicker platform={platform} />
        </div>
        {/* It gives up its width before the header overflows, as a style's wider type leaves less of it. */}
        <div className="w-10 min-w-10 md:w-48 xl:w-64">{children}</div>
        <div className="hidden self-stretch lg:flex">
          <Separator orientation="vertical" />
        </div>
        <ModeSwitcher />
      </SplitHeaderActions>
    </SplitHeader>
  );
}

export { ZuiHeader };
