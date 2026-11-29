import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TestHost } from '../../../../../src/test/test-host';

import { MainNav, MainNavItem } from './main-nav';

const items = [
  { name: 'Guide', url: '/guide' },
  { name: 'API', url: '/guide/api' },
  { name: 'Blog', url: '/blog' },
];

const link = (name: string) => page.getByRole('link', { name });

describe('MainNav', () => {
  it('links each section, and marks the deepest the page is in', async () => {
    await render(
      <TestHost pathname="/guide/api/client">
        <MainNav items={items} />
      </TestHost>,
    );

    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect.element(nav.getByRole('link', { name: 'Blog' })).toHaveAttribute('href', '/blog');
    await expect.element(link('API')).toHaveAttribute('aria-current', 'page');
    await expect.element(link('Guide')).not.toHaveAttribute('aria-current');
  });

  it('marks the section the host names in place of the deepest the page is in, and none for null', async () => {
    const { rerender } = await render(
      <TestHost pathname="/guide/api/client">
        <MainNav items={items} current="/blog" />
      </TestHost>,
    );
    await expect.element(link('Blog')).toHaveAttribute('aria-current', 'page');
    await expect.element(link('API')).not.toHaveAttribute('aria-current');

    await rerender(
      <TestHost pathname="/guide/api/client">
        <MainNav items={items} current={null} />
      </TestHost>,
    );
    await expect.element(link('Blog')).not.toHaveAttribute('aria-current');
    await expect.element(link('API')).not.toHaveAttribute('aria-current');
  });

  it('draws nothing for a site with no section', async () => {
    await render(
      <TestHost>
        <MainNav items={[]} />
      </TestHost>,
    );

    await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
  });

  it('refuses an item outside it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(
      render(
        <TestHost>
          <MainNavItem href="/blog">Blog</MainNavItem>
        </TestHost>,
      ),
    ).rejects.toThrow('MainNavItem must be inside MainNav');
  });

  it("draws the host's own items, marked as its own are, and runs their handlers", async () => {
    const onClick = vi.fn();
    await render(
      <TestHost pathname="/blog/post">
        <MainNav items={items} aria-label="Sections">
          <MainNavItem href="/blog" onClick={onClick}>
            News <span>new</span>
          </MainNavItem>
        </MainNav>
      </TestHost>,
    );

    await userEvent.click(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'News new' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await expect.element(link('News new')).toHaveAttribute('aria-current', 'page');
    await expect.poll(() => page.getByRole('link').all()).toHaveLength(1);
  });
});
