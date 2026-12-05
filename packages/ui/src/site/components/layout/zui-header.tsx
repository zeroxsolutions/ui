'use client';

import type { ComponentProps, ReactNode } from 'react';

import { ThemeToggle } from '../../../../registry/bases/base-ui/components/general/theme-toggle';
import {
  SplitHeader,
  SplitHeaderActions,
  SplitHeaderLabel,
  SplitHeaderNav,
} from '../../../../registry/bases/base-ui/components/layout/split-header';
import { Separator } from '../../../../registry/bases/base-ui/ui/separator';
import type { DocsPageGroup } from '../../lib/docs-pages';
import { SiteLogo } from '../general/site-logo';
import { SiteHomeLink } from '../navigation/site-home-link';
import { SiteLinkNav } from '../navigation/site-link-nav';
import { SiteNavSheet } from '../navigation/site-nav-sheet';
import { StylePicker } from '../navigation/style-picker';

interface ZuiHeaderProps extends ComponentProps<typeof SplitHeader> {
  /** The docs the app serves, which the phone's menu lists. */
  docs: DocsPageGroup[];
}

/**
 * The header of every zui docs site. Its children are the app's search, drawn in a slot of the header's width. Reads
 * the host and a `SiteNavProvider`.
 */
function ZuiHeader({ docs, children, ...props }: ZuiHeaderProps): ReactNode {
  return (
    <SplitHeader data-slot="zui-header" {...props}>
      {/* On a phone the menu's word gives way first, then the name's. The factors are so far apart because a word
          gives way whole at the first fraction of a pixel it lacks. */}
      <SiteHomeLink className="max-sm:min-w-9 sm:shrink-0">
        <SiteLogo />
        <SplitHeaderLabel>ZUI</SplitHeaderLabel>
      </SiteHomeLink>
      <div className="max-sm:min-w-13 max-sm:shrink-99999 sm:shrink-0 lg:hidden">
        <SiteNavSheet docs={docs} />
      </div>
      <div className="hidden lg:block">
        <SplitHeaderNav>
          <SiteLinkNav />
        </SplitHeaderNav>
      </div>
      <SplitHeaderActions className="min-w-0 shrink">
        <div className="hidden md:block">
          <StylePicker platform="web" />
        </div>
        {/* It gives up its width, down to what it holds, before the header overflows, as a style's wider type leaves
            less of it. */}
        <div className="w-10 min-w-min md:w-48 xl:w-64">{children}</div>
        <div className="hidden self-stretch lg:flex">
          <Separator orientation="vertical" />
        </div>
        <ThemeToggle />
      </SplitHeaderActions>
    </SplitHeader>
  );
}

export { ZuiHeader };
