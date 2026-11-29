import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../test/nova-style.css';
import { drawingIn, expectPlaying, playMotion, settled } from '../../../../test/motion';
import { TestHost } from '../../../test/test-host';

import { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';
import type { DocsPageGroup } from '../../lib/docs-pages';
import { type SiteNav, SiteNavProvider } from '../../providers/site-nav-provider';

import { SiteMobileNav } from './site-mobile-nav';

const groups: DocsPageGroup[] = [{ pages: [{ name: 'Introduction', url: '/docs' }] }];

const nav: SiteNav = {
  locate: (pathname) => ({ platform: pathname.startsWith('/native') ? 'native' : 'web' }),
  home: () => '/',
  items: () => [{ href: '/blocks', label: 'Blocks', pattern: '/blocks' }],
  counterpart: () => '/',
  withEngine: (href) => href,
};

function renderNav(pathname = '/docs') {
  return render(
    <TestHost pathname={pathname}>
      <SiteNavProvider nav={nav}>
        <SidebarProvider>
          <SiteMobileNav docs={{ web: groups }} />
        </SidebarProvider>
      </SiteNavProvider>
    </TestHost>,
  );
}

const menu = () => page.getByRole('button', { name: 'Menu' });

// The site draws its style from `<html>`, which the sheet's portal sits under.
beforeEach(() => {
  document.documentElement.classList.add('style-nova');
});

afterEach(() => {
  document.documentElement.classList.remove('style-nova');
  localStorage.clear();
});

describe('SiteMobileNav', () => {
  it("opens a sheet listing the site's sections and the docs' pages, the current one marked", async () => {
    await renderNav();

    await userEvent.click(menu());

    const list = page.getByRole('navigation', { name: 'Docs' });
    await expect.element(list.getByRole('link', { name: 'Blocks' })).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Introduction' })).toHaveAttribute('aria-current', 'page');
  });

  it('closes when a link in it is followed', async () => {
    await renderNav();
    await userEvent.click(menu());

    await userEvent.click(page.getByRole('link', { name: 'Blocks' }));

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers the native style picker on a native page', async () => {
    await renderNav('/native/components/nativewind/button');

    await userEvent.click(menu());

    await expect.element(page.getByRole('dialog').getByRole('button', { name: /^Style\s*Vega/ })).toBeVisible();
  });

  it('offers the web style picker on a web page', async () => {
    await renderNav();

    await userEvent.click(menu());

    await expect.element(page.getByRole('dialog').getByRole('button', { name: /^Style\s*Nova/ })).toBeVisible();
  });
});

describe('SiteMobileNav with motion', () => {
  playMotion();

  it('plays its icon while the pointer or the focus is on the button', async () => {
    await renderNav();

    await userEvent.hover(menu());
    await expectPlaying(menu().element(), drawingIn(menu().element()));
    await userEvent.unhover(menu());
    const rest = await settled(menu().element());

    await userEvent.tab();
    await expect.element(menu()).toHaveFocus();
    await expectPlaying(menu().element(), rest);
  });
});
