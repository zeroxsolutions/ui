import type { ReactNode } from 'react';
import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { DESKTOP, describeVisual, MOBILE } from '../../../../test/visual';
import { TestHost } from '../../../test/test-host';
import { type SiteNav, SiteNavProvider } from '../../providers/site-nav-provider';
import { ModeSwitcher } from '../../../../registry/bases/base-ui/components/general/mode-switcher';
import {
  SiteHeader,
  SiteHeaderActions,
  SiteHeaderNav,
} from '../../../../registry/bases/base-ui/components/layout/site-header';
import { LinkTabs, LinkTabsItem } from '../../../../registry/bases/base-ui/components/navigation/link-tabs';
import { Separator } from '../../../../registry/bases/base-ui/ui/separator';
import { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';
import type { DocsPageGroup } from '../../lib/docs-pages';
import { SiteLogo } from '../general/site-logo';
import { PlatformSwitch } from '../navigation/platform-switch';
import { SiteHomeLink } from '../navigation/site-home-link';
import { SiteMainNav } from '../navigation/site-main-nav';
import { SiteMobileNav } from '../navigation/site-mobile-nav';
import { SiteSearch } from '../navigation/site-search';
import { StylePicker } from '../navigation/style-picker';

const PATHNAME = '/docs/components/button';

const nav: SiteNav = {
  locate: () => ({ platform: 'web' }),
  home: () => '/',
  items: () => [
    { href: '/docs', label: 'Docs', pattern: '/docs' },
    { href: '/docs/components', label: 'Components', pattern: '/docs/components{/*rest}' },
    { href: '/blocks', label: 'Blocks', pattern: '/blocks' },
  ],
  counterpart: () => '/native/docs/components/button',
  withEngine: (href) => href,
};

const groups: DocsPageGroup[] = [
  { pages: [{ name: 'Introduction', url: '/docs' }] },
  { name: 'Components', pages: [{ name: 'Button', url: PATHNAME }] },
];

/** `children` on the docs' host and nav, on the button's page. */
function OnTheDocs({ children }: { children: ReactNode }): ReactNode {
  return (
    <TestHost pathname={PATHNAME}>
      <SiteNavProvider nav={nav}>{children}</SiteNavProvider>
    </TestHost>
  );
}

/** The header as the web docs' layout composes it. */
const header = (): ReactNode => (
  <OnTheDocs>
    <SidebarProvider className="min-h-0">
      <SiteHeader className="w-full">
        <SiteHomeLink>
          <SiteLogo />
          ZUI
        </SiteHomeLink>
        <div className="lg:hidden">
          <SiteMobileNav docs={{ web: groups }} />
        </div>
        <SiteHeaderNav className="hidden lg:flex">
          <SiteMainNav />
        </SiteHeaderNav>
        <SiteHeaderActions>
          <PlatformSwitch />
          <div className="hidden md:block">
            <StylePicker platform="web" />
          </div>
          <div className="w-10 min-w-10 md:w-48 xl:w-64">
            <SiteSearch docs={{ web: groups }} onSearch={() => Promise.resolve([])} />
          </div>
          <div className="hidden self-stretch lg:flex">
            <Separator orientation="vertical" />
          </div>
          <ModeSwitcher />
        </SiteHeaderActions>
      </SiteHeader>
    </SidebarProvider>
  </OnTheDocs>
);

describeVisual('the docs chrome', [
  { name: 'site-header', widths: [DESKTOP, MOBILE], render: header },
  {
    name: 'style-picker-open',
    window: true,
    render: header,
    arrange: async () => {
      await userEvent.click(page.getByRole('button', { name: /^Style/ }));
      await expect.element(page.getByRole('menu')).toBeVisible();
      return undefined;
    },
  },
  {
    name: 'mobile-menu-open',
    window: true,
    widths: [MOBILE],
    render: header,
    arrange: async () => {
      await userEvent.click(page.getByRole('button', { name: 'Menu' }));
      await expect.element(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
      return undefined;
    },
  },
  {
    name: 'platform-switch',
    render: () => (
      <OnTheDocs>
        <PlatformSwitch />
      </OnTheDocs>
    ),
  },
  {
    name: 'link-tabs',
    render: () => (
      <OnTheDocs>
        <LinkTabs variant="line" aria-label="Base">
          <LinkTabsItem href={PATHNAME} current>
            Base UI
          </LinkTabsItem>
          <LinkTabsItem href="/docs/components/radix/button" current={false}>
            Radix
          </LinkTabsItem>
        </LinkTabs>
      </OnTheDocs>
    ),
  },
]);
