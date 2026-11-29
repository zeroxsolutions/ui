import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../../test/nova-style.css';
import { TestHost } from '../../../../../src/test/test-host';

import { DocsSidebar } from './docs-sidebar';
import {
  MobileNav,
  MobileNavContent,
  MobileNavHeader,
  MobileNavItem,
  MobileNavList,
  MobileNavTitle,
  MobileNavTrigger,
} from './mobile-nav';

const items = [
  { name: 'Guide', url: '/guide' },
  { name: 'Blog', url: '/blog' },
];

const trigger = () => page.getByRole('button', { name: 'Menu' });
const sheet = () => page.getByRole('dialog');

// An app draws its style from `<html>`, which the sheet's portal sits under.
beforeEach(() => {
  document.documentElement.classList.add('style-nova');
});
afterEach(() => {
  document.documentElement.classList.remove('style-nova');
});

function composed(onClick = vi.fn()) {
  return (
    <TestHost pathname="/guide/install">
      <MobileNav items={items}>
        <MobileNavTrigger>Menu</MobileNavTrigger>
        <MobileNavContent>
          <MobileNavHeader>
            <MobileNavTitle>Browse</MobileNavTitle>
          </MobileNavHeader>
          <MobileNavList aria-label="Sections">
            <MobileNavItem href="/guide" onClick={onClick}>
              The guide
            </MobileNavItem>
          </MobileNavList>
          <DocsSidebar tree={[{ name: 'Install', url: '/guide/install' }]} />
        </MobileNavContent>
      </MobileNav>
    </TestHost>
  );
}

describe('MobileNav', () => {
  it('opens from its trigger on the sections, the one the page is in marked', async () => {
    await render(
      <TestHost pathname="/guide/install">
        <MobileNav items={items} />
      </TestHost>,
    );
    await expect.element(sheet()).not.toBeInTheDocument();

    await userEvent.click(trigger());

    await expect.element(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
    const nav = sheet().getByRole('navigation', { name: 'Main' });
    await expect.element(nav.getByRole('link', { name: 'Guide' })).toHaveAttribute('aria-current', 'page');
    await expect.element(nav.getByRole('link', { name: 'Blog' })).not.toHaveAttribute('aria-current');
  });

  it('closes when a link in it is followed', async () => {
    await render(
      <TestHost>
        <MobileNav items={items} />
      </TestHost>,
    );
    await userEvent.click(trigger());

    await userEvent.click(page.getByRole('link', { name: 'Blog' }));

    await expect.element(sheet()).not.toBeInTheDocument();
  });

  it('stays open for a link opened in another tab, and for what is no link', async () => {
    await render(
      <TestHost>
        <MobileNav items={items} />
      </TestHost>,
    );
    await userEvent.click(trigger());

    await userEvent.click(page.getByRole('link', { name: 'Blog' }), { modifiers: ['Meta'] });
    await expect.element(sheet()).toHaveAttribute('data-open');
    await userEvent.click(page.getByText('Menu', { exact: true }).last());

    await expect.element(sheet()).toHaveAttribute('data-open');
  });

  it("holds a sidebar and items of the host's, and closes on a link of either", async () => {
    const onClick = vi.fn();
    await render(composed(onClick));
    await userEvent.click(trigger());
    await expect.element(page.getByRole('dialog', { name: 'Browse' })).toBeVisible();

    await userEvent.click(page.getByRole('navigation', { name: 'Docs' }).getByRole('link', { name: 'Install' }));
    await expect.element(sheet()).not.toBeInTheDocument();
    await userEvent.click(trigger());
    await userEvent.click(page.getByRole('link', { name: 'The guide' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await expect.element(sheet()).not.toBeInTheDocument();
  });
});
