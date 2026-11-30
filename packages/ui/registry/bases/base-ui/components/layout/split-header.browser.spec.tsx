import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../../test/nova-style.css';
import { TestHost } from '../../../../../src/test/test-host';

import { SearchIcon } from '../../icons/lucide/search-icon';
import { Button } from '../../ui/button';
import { SidebarProvider } from '../../ui/sidebar';
import { ThemeToggle } from '../general/theme-toggle';
import {
  NavSheet,
  NavSheetContent,
  NavSheetHeader,
  NavSheetList,
  NavSheetTitle,
  NavSheetTrigger,
} from '../navigation/nav-sheet';

import { SplitHeader, SplitHeaderActions, SplitHeaderBrand, SplitHeaderLabel, SplitHeaderNav } from './split-header';

describe('SplitHeader', () => {
  it("is the page's banner, whose brand is the host's own link", async () => {
    const onClick = vi.fn();
    await render(
      <TestHost>
        <SplitHeader>
          <SplitHeaderBrand href="/" onClick={onClick}>
            Harbor
          </SplitHeaderBrand>
          <SplitHeaderNav>
            <a href="/guide">Guide</a>
          </SplitHeaderNav>
          <SplitHeaderActions>
            <button type="button">Sign in</button>
          </SplitHeaderActions>
        </SplitHeader>
      </TestHost>,
    );
    const header = page.getByRole('banner');
    // TestHost's link cancels the navigation a plain anchor would make, so the page is still here to assert on.
    await userEvent.click(header.getByRole('link', { name: 'Harbor' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await expect.element(header.getByRole('link', { name: 'Guide' })).toBeVisible();
    await expect.element(header.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  it('refuses a brand with no host above it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(render(<SplitHeaderBrand href="/">Harbor</SplitHeaderBrand>)).rejects.toThrow(
      'useHost needs a HostProvider',
    );
  });
});

describe('SplitHeader on a narrow phone', () => {
  const { innerWidth, innerHeight } = window;
  const pressed = vi.fn<(name: string) => void>();
  const setTheme = vi.fn();
  const header = page.getByRole('banner');
  const brand = header.getByRole('link', { name: 'Harbor' });
  const menu = header.getByRole('button', { name: 'Menu' });

  afterEach(async () => {
    document.documentElement.classList.remove('style-nova');
    pressed.mockClear();
    setTheme.mockClear();
    await page.viewport(innerWidth, innerHeight);
  });

  async function renderAt(width: number, { menuLabel, action }: { menuLabel: ReactNode; action: string }) {
    document.documentElement.classList.add('style-nova');
    await page.viewport(width, 640);
    await render(
      <TestHost setTheme={setTheme}>
        <SidebarProvider>
          <SplitHeader>
            <SplitHeaderBrand href="/" onClick={() => pressed('brand')}>
              <SearchIcon aria-hidden />
              <SplitHeaderLabel>Harbor</SplitHeaderLabel>
            </SplitHeaderBrand>
            <SplitHeaderNav>
              <NavSheet items={[{ name: 'Guide', url: '/guide' }]}>
                <NavSheetTrigger>{menuLabel}</NavSheetTrigger>
                <NavSheetContent>
                  <NavSheetHeader>
                    <NavSheetTitle>Sections</NavSheetTitle>
                  </NavSheetHeader>
                  <NavSheetList />
                </NavSheetContent>
              </NavSheet>
            </SplitHeaderNav>
            <SplitHeaderActions>
              <Button size="sm" onClick={() => pressed('action')}>
                {action}
              </Button>
              <ThemeToggle />
            </SplitHeaderActions>
          </SplitHeader>
        </SidebarProvider>
      </TestHost>,
    );
    await expect
      .poll(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      .toBeLessThanOrEqual(0);
  }

  it.each([
    {
      menu: 'a menu whose word gives way',
      menuLabel: <SplitHeaderLabel>Menu</SplitHeaderLabel>,
      action: 'Open your account',
    },
    { menu: 'a menu that keeps its word', menuLabel: 'Menu', action: 'Your account' },
  ])('keeps every control in reach at 320px, beside $menu', async (at) => {
    await renderAt(320, at);

    await userEvent.click(brand);
    await userEvent.click(header.getByRole('button', { name: at.action }));
    await userEvent.click(header.getByRole('button', { name: 'Toggle theme' }));
    expect(pressed.mock.calls.flat()).toEqual(['brand', 'action']);
    expect(setTheme).toHaveBeenCalledWith('dark');

    await userEvent.click(menu);
    await expect.element(page.getByRole('dialog').getByRole('link', { name: 'Guide' })).toBeVisible();
  });

  it("gives up the nav's word before the brand's", async () => {
    await renderAt(320, { menuLabel: <SplitHeaderLabel>Menu</SplitHeaderLabel>, action: 'Your account' });

    await expect.element(brand.getByText('Harbor', { exact: true })).toBeInViewport();
    await expect.element(menu.getByText('Menu', { exact: true })).not.toBeInViewport();
  });
});
