import type { ReactNode } from 'react';
import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { DESKTOP, describeVisual, MOBILE } from '../../../../test/visual';
import { TestHost } from '../../../test/test-host';
import { type SiteNav, SiteNavProvider } from '../../providers/site-nav-provider';
import { LinkTabs, LinkTabsItem } from '../../../../registry/bases/base-ui/components/navigation/link-tabs';
import { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';
import type { DocsPageGroup } from '../../lib/docs-pages';
import { PlatformSwitch } from '../navigation/platform-switch';
import { SiteSearch } from '../navigation/site-search';

import { SiteLayout, SiteLayoutHeader, SiteLayoutMain } from './site-layout';
import { ZuiFooter, ZuiFooterLink } from './zui-footer';
import { ZuiHeader } from './zui-header';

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

const siteHeader = (): ReactNode => (
  <ZuiHeader docs={{ web: groups }}>
    <SiteSearch docs={{ web: groups }} onSearch={() => Promise.resolve([])} />
  </ZuiHeader>
);

/** The header alone, in the provider its menu reads, which is as tall as the window unless told otherwise. */
const header = (): ReactNode => (
  <OnTheDocs>
    <SidebarProvider className="min-h-0">
      <div className="w-full">{siteHeader()}</div>
    </SidebarProvider>
  </OnTheDocs>
);

/** A page of the site under the header, as every layout composes it. */
const site = (): ReactNode => (
  <OnTheDocs>
    <SiteLayout>
      <SiteLayoutHeader>{siteHeader()}</SiteLayoutHeader>
      <SiteLayoutMain />
    </SiteLayout>
  </OnTheDocs>
);

describeVisual('the docs chrome', [
  { name: 'site-header', widths: [DESKTOP, MOBILE], render: header },
  {
    name: 'style-picker-open',
    window: true,
    render: site,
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
    render: site,
    arrange: async () => {
      await userEvent.click(page.getByRole('button', { name: 'Menu' }));
      await expect.element(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
      return undefined;
    },
  },
  {
    name: 'site-footer',
    render: () => (
      <ZuiFooter>
        <ZuiFooterLink href="https://base-ui.com">Base UI</ZuiFooterLink>
      </ZuiFooter>
    ),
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
