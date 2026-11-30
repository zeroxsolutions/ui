import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { SidebarProvider } from '@/registry/bases/base-ui/ui/sidebar';

import { TestHost } from '../../../../../src/test/test-host';

import {
  GroupedSidebar,
  GroupedSidebarSection,
  GroupedSidebarSectionContent,
  GroupedSidebarSectionLabel,
  GroupedSidebarItem,
  GroupedSidebarTree,
  type GroupedSidebarNode,
} from './grouped-sidebar';

const tree: GroupedSidebarNode[] = [
  { name: 'Introduction', url: '/guide' },
  {
    name: 'Server',
    url: '/guide/server',
    children: [
      { name: 'Install', url: '/guide/server/install' },
      { name: 'Storage', children: [{ name: 'Buckets', url: '/guide/server/buckets' }] },
    ],
  },
  { name: 'Changelog', url: 'https://example.com/guide' },
  { name: 'Empty', children: [] },
];

function at(pathname: string, sidebar: ReactNode) {
  return render(
    <TestHost pathname={pathname}>
      <SidebarProvider>{sidebar}</SidebarProvider>
    </TestHost>,
  );
}

const link = (name: string) => page.getByRole('link', { name });

describe('GroupedSidebar', () => {
  it('is a landmark named Docs, or by the name a host gives it', async () => {
    await at(
      '/guide',
      <>
        <GroupedSidebar tree={tree} />
        <GroupedSidebar tree={tree} aria-label="Chapters" />
      </>,
    );

    await expect.element(page.getByRole('navigation', { name: 'Pages' })).toBeVisible();
    await expect.element(page.getByRole('navigation', { name: 'Chapters' })).toBeVisible();
  });

  it('marks the page being read, and no other', async () => {
    await at('/guide', <GroupedSidebar tree={tree} />);

    await expect.element(link('Introduction')).toHaveAttribute('aria-current', 'page');
    expect(
      page
        .getByRole('link')
        .elements()
        .filter((element) => element.hasAttribute('aria-current')),
    ).toHaveLength(1);
  });

  it("never marks another site's page, whose path may match", async () => {
    await at('/guide', <GroupedSidebar tree={tree} />);

    await expect.element(link('Changelog')).toHaveAttribute('href', 'https://example.com/guide');
    await expect.element(link('Changelog')).not.toHaveAttribute('aria-current');
  });

  it("lists a folder's own page first in its group, then the folders inside it, and no empty one", async () => {
    await at('/', <GroupedSidebar tree={tree} />);

    expect(
      page
        .getByRole('link')
        .elements()
        .map((element) => element.textContent),
    ).toEqual(['Introduction', 'Server', 'Install', 'Buckets', 'Changelog']);
    await expect.element(page.getByText('Storage')).toBeVisible();
    await expect.element(page.getByText('Empty')).not.toBeInTheDocument();
  });

  it('cuts a title longer than the list, and names the link by all of it', async () => {
    const name = 'A page whose title is far longer than the list that holds it is wide, by a whole sentence';
    await at('/', <GroupedSidebar tree={[{ name, url: '/long' }]} />);

    const text = link(name).getByText(name, { exact: true }).element();

    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    await expect.element(link(name)).toHaveAccessibleName(name);
  });

  it("marks a folder's own page while it is read", async () => {
    await at('/guide/server', <GroupedSidebar tree={tree} />);

    await expect.element(link('Server')).toHaveAttribute('aria-current', 'page');
  });

  it('draws nothing for a tree with no page', async () => {
    await at('/', <GroupedSidebar tree={[{ name: 'Empty', children: [] }]} />);

    await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
  });

  it('refuses a tree outside it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(at('/', <GroupedSidebarTree />)).rejects.toThrow('GroupedSidebarTree must be inside GroupedSidebar');
  });

  it("draws the groups a host composes beside the tree's own, and runs their handlers", async () => {
    const onClick = vi.fn();
    await at(
      '/blog',
      <GroupedSidebar tree={tree}>
        <GroupedSidebarSection>
          <GroupedSidebarSectionLabel>Sections</GroupedSidebarSectionLabel>
          <GroupedSidebarSectionContent>
            <GroupedSidebarItem href="/blog" onClick={onClick}>
              Blog
            </GroupedSidebarItem>
          </GroupedSidebarSectionContent>
        </GroupedSidebarSection>
        <GroupedSidebarTree />
      </GroupedSidebar>,
    );

    await userEvent.click(link('Blog'));

    expect(onClick).toHaveBeenCalledTimes(1);
    await expect.element(link('Blog')).toHaveAttribute('aria-current', 'page');
    await expect.element(page.getByTestId('grouped-sidebar-section-label').first()).toHaveTextContent('Sections');
    await expect.element(link('Introduction')).toBeVisible();
  });
});
