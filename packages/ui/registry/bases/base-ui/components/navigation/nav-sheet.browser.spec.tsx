import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { SidebarProvider } from '@/registry/bases/base-ui/ui/sidebar';

import '../../../../../test/nova-style.css';
import { TestHost } from '../../../../../src/test/test-host';

import { GroupedSidebar } from './grouped-sidebar';
import {
  NavSheet,
  NavSheetContent,
  NavSheetHeader,
  NavSheetItem,
  NavSheetList,
  NavSheetTitle,
  NavSheetTrigger,
} from './nav-sheet';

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
      <SidebarProvider>
        <NavSheet items={items}>
          <NavSheetTrigger>Menu</NavSheetTrigger>
          <NavSheetContent>
            <NavSheetHeader>
              <NavSheetTitle>Browse</NavSheetTitle>
            </NavSheetHeader>
            <NavSheetList aria-label="Sections">
              <NavSheetItem href="/guide" onClick={onClick}>
                The guide
              </NavSheetItem>
            </NavSheetList>
            <GroupedSidebar tree={[{ name: 'Install', url: '/guide/install' }]} />
          </NavSheetContent>
        </NavSheet>
      </SidebarProvider>
    </TestHost>
  );
}

describe('NavSheet', () => {
  it("draws its sheet in the page's own sidebar provider, and adds none", async () => {
    await render(
      <TestHost>
        <SidebarProvider>
          <NavSheet items={items} />
        </SidebarProvider>
      </TestHost>,
    );

    await userEvent.click(trigger());

    await expect.element(sheet()).toBeVisible();
    expect(document.querySelectorAll('[data-slot=sidebar-wrapper]')).toHaveLength(1);
  });

  it('marks the section the host names in place of the one the page is in', async () => {
    await render(
      <TestHost pathname="/guide/install">
        <SidebarProvider>
          <NavSheet items={items} current="/blog" />
        </SidebarProvider>
      </TestHost>,
    );

    await userEvent.click(trigger());

    await expect.element(sheet().getByRole('link', { name: 'Blog' })).toHaveAttribute('aria-current', 'page');
    await expect.element(sheet().getByRole('link', { name: 'Guide' })).not.toHaveAttribute('aria-current');
  });

  it('opens from its trigger on the sections, the one the page is in marked', async () => {
    await render(
      <TestHost pathname="/guide/install">
        <SidebarProvider>
          <NavSheet items={items} />
        </SidebarProvider>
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
        <SidebarProvider>
          <NavSheet items={items} />
        </SidebarProvider>
      </TestHost>,
    );
    await userEvent.click(trigger());

    await userEvent.click(page.getByRole('link', { name: 'Blog' }));

    await expect.element(sheet()).not.toBeInTheDocument();
  });

  it('stays open for a link opened in another tab, and for what is no link', async () => {
    await render(
      <TestHost>
        <SidebarProvider>
          <NavSheet items={items} />
        </SidebarProvider>
      </TestHost>,
    );
    await userEvent.click(trigger());

    await userEvent.click(page.getByRole('link', { name: 'Blog' }), { modifiers: ['Meta'] });
    await expect.element(sheet()).toHaveAttribute('data-open');
    await userEvent.click(page.getByText('Menu', { exact: true }).last());

    await expect.element(sheet()).toHaveAttribute('data-open');
  });

  it('closes on Escape, and hands the focus back to its trigger', async () => {
    await render(
      <TestHost>
        <SidebarProvider>
          <NavSheet items={items} />
        </SidebarProvider>
      </TestHost>,
    );
    await userEvent.click(trigger());
    await expect.element(sheet()).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(sheet()).not.toBeInTheDocument();
    await expect.element(trigger()).toHaveFocus();
  });

  it('hands the focus back to its trigger after a link is followed', async () => {
    await render(
      <TestHost>
        <SidebarProvider>
          <NavSheet items={items} />
        </SidebarProvider>
      </TestHost>,
    );
    await userEvent.click(trigger());

    await userEvent.click(page.getByRole('link', { name: 'Blog' }));

    await expect.element(trigger()).toHaveFocus();
  });

  it('cuts a name longer than the sheet, and names the link by all of it', async () => {
    const name = 'A page whose title is far longer than the list that holds it is wide, by a whole sentence';
    await render(
      <TestHost>
        <SidebarProvider>
          <NavSheet items={[{ name, url: '/long' }]} />
        </SidebarProvider>
      </TestHost>,
    );
    await userEvent.click(trigger());

    const link = page.getByRole('link', { name });
    const text = link.getByText(name, { exact: true }).element();

    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    await expect.element(link).toHaveAccessibleName(name);
  });

  it('lists no section, and no landmark, for a site with none', async () => {
    await render(
      <TestHost>
        <SidebarProvider>
          <NavSheet items={[]} />
        </SidebarProvider>
      </TestHost>,
    );

    await userEvent.click(trigger());

    await expect.element(sheet()).toBeVisible();
    await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
  });

  it('refuses a part outside it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const alone: [string, ReactNode][] = [
      ['NavSheetContent', <NavSheetContent>Sections</NavSheetContent>],
      ['NavSheetList', <NavSheetList />],
      ['NavSheetItem', <NavSheetItem href="/blog">Blog</NavSheetItem>],
    ];

    for (const [name, part] of alone) {
      await expect(render(<TestHost>{part}</TestHost>)).rejects.toThrow(`${name} must be inside NavSheet`);
    }
  });

  it('puts what it is given straight in the sheet, which the style lays out', async () => {
    await render(composed());
    await userEvent.click(trigger());

    const content = page.getByRole('dialog', { name: 'Browse' }).element();
    const given = ['nav-sheet-header', 'nav-sheet-list', 'grouped-sidebar'].map((slot) =>
      content.querySelector(`[data-slot=${slot}]`),
    );

    expect(given.map((part) => part?.parentElement)).toEqual([content, content, content]);
  });

  it("runs the host's own click handler on the sheet, and still closes on a link", async () => {
    const onClick = vi.fn();
    await render(
      <TestHost>
        <SidebarProvider>
          <NavSheet items={items}>
            <NavSheetTrigger>Menu</NavSheetTrigger>
            <NavSheetContent onClick={onClick}>
              <NavSheetList />
            </NavSheetContent>
          </NavSheet>
        </SidebarProvider>
      </TestHost>,
    );
    await userEvent.click(trigger());

    await userEvent.click(page.getByRole('link', { name: 'Blog' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await expect.element(sheet()).not.toBeInTheDocument();
  });

  it("holds a sidebar and items of the host's, and closes on a link of either", async () => {
    const onClick = vi.fn();
    await render(composed(onClick));
    await userEvent.click(trigger());
    await expect.element(page.getByRole('dialog', { name: 'Browse' })).toBeVisible();

    await userEvent.click(page.getByRole('navigation', { name: 'Pages' }).getByRole('link', { name: 'Install' }));
    await expect.element(sheet()).not.toBeInTheDocument();
    await userEvent.click(trigger());
    await userEvent.click(page.getByRole('link', { name: 'The guide' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await expect.element(sheet()).not.toBeInTheDocument();
  });
});
