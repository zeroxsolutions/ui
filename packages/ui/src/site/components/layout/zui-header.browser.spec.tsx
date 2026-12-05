import type { ReactNode } from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { layOutAt, outOfReach } from '../../../../test/reach';
import '../../../../test/docs-zone.css';
import { TestHost } from '../../../test/test-host';
import { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';
import { Button } from '../../../../registry/bases/base-ui/ui/button';
import { PLATFORM_STYLES } from '../../constants/platform-styles';
import { type SiteNav, SiteNavProvider } from '../../providers/site-nav-provider';
import { SiteSearch } from '../navigation/site-search';

import { ZuiHeader } from './zui-header';

const nav: SiteNav = {
  home: () => '/',
  items: () =>
    ['Docs', 'Components', 'Blocks', 'Icons', 'Editor'].map((label) => ({
      href: `/${label.toLowerCase()}`,
      label,
      pattern: `/${label.toLowerCase()}{/*rest}`,
    })),
};

const header = (search: ReactNode): ReactNode => (
  <TestHost pathname="/docs">
    <SiteNavProvider nav={nav}>
      <SidebarProvider>
        <div className="w-full min-w-0">
          <ZuiHeader docs={[]}>{search}</ZuiHeader>
        </div>
      </SidebarProvider>
    </SiteNavProvider>
  </TestHost>
);

// A font that lands after the first measure changes every width.
beforeAll(async () => {
  await document.fonts.load('16px "Geist Variable"');
});

describe('ZuiHeader', () => {
  it('draws no platform switch', async () => {
    await render(header(<SiteSearch docs={[]} onSearch={() => Promise.resolve([])} />));

    await expect.element(page.getByRole('banner')).toBeVisible();
    await expect.element(page.getByRole('navigation', { name: 'Platform' })).not.toBeInTheDocument();
  });
});

describe.each(PLATFORM_STYLES.web.flatMap((style) => (['light', 'dark'] as const).map((theme) => ({ style, theme }))))(
  'ZuiHeader in $style, $theme',
  ({ style, theme }) => {
    const { innerWidth, innerHeight } = window;

    afterEach(async () => {
      document.documentElement.classList.remove(`style-${style}`, 'dark');
      await page.viewport(innerWidth, innerHeight);
    });

    it('keeps every control in reach at every width', { timeout: 60_000 }, async () => {
      document.documentElement.classList.add(`style-${style}`);
      document.documentElement.classList.toggle('dark', theme === 'dark');
      await render(header(<SiteSearch docs={[]} onSearch={() => Promise.resolve([])} />));
      const row = page.getByRole('banner').element().firstElementChild;
      if (!row) throw new Error('the header has no row');

      const wrong: string[] = [];
      for (const width of [320, 360, 375, 390, 640, 768, 1024, 1100, 1200, 1280, 1440]) {
        await layOutAt(width);
        wrong.push(...(await outOfReach(row)).map((each) => `${width}: ${each}`));
      }
      expect(wrong).toEqual([]);

      await layOutAt(1280);
      await userEvent.click(page.getByRole('button', { name: 'Toggle theme' }));
      await userEvent.click(page.getByRole('link', { name: 'Editor' }));
      await userEvent.click(page.getByRole('button', { name: 'Search documentation' }));
      await expect.element(page.getByRole('dialog', { name: 'Search documentation' })).toBeVisible();
    });

    it("keeps the theme's toggle clear of a search wider than its slot", async () => {
      document.documentElement.classList.add(`style-${style}`);
      document.documentElement.classList.toggle('dark', theme === 'dark');
      await layOutAt(1280);
      await render(header(<Button variant="outline">Search the documentation of zui</Button>));
      const toggle = page.getByRole('button', { name: 'Toggle theme' });

      await userEvent.click(toggle);
      await userEvent.click(page.getByRole('button', { name: 'Search the documentation' }));
      const row = page.getByRole('banner').element().firstElementChild;
      if (!row) throw new Error('the header has no row');
      expect((await outOfReach(row)).filter((each) => each.endsWith('covered'))).toEqual([]);
    });
  },
);
