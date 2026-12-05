import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TestHost } from '../../../test/test-host';
import { type SiteNav, SiteNavProvider } from '../../providers/site-nav-provider';

import { SiteLinkNav } from './site-link-nav';

const nav: SiteNav = {
  locate: () => ({ platform: 'web' }),
  home: () => '/',
  items: () => [
    { href: '/docs', label: 'Docs', pattern: '/docs{/installation}' },
    { href: '/docs/components/base', label: 'Components', pattern: '/docs/components{/*rest}' },
    { href: '/blocks', label: 'Blocks', pattern: '/blocks' },
  ],
  counterpart: () => '/',
  withEngine: (href) => href,
};

/** Each section's name, with the mark it carries. */
async function sectionsAt(pathname: string): Promise<(string | null)[][]> {
  await render(
    <TestHost pathname={pathname}>
      <SiteNavProvider nav={nav}>
        <SiteLinkNav />
      </SiteNavProvider>
    </TestHost>,
  );
  return page
    .getByRole('link')
    .elements()
    .map((link) => [link.textContent, link.getAttribute('aria-current')]);
}

describe('SiteLinkNav', () => {
  it("marks the section whose pages the page is one of, where the section's own link is no part of its path", async () => {
    const sections = await sectionsAt('/docs/components/radix/button');

    expect(sections.filter(([, current]) => current !== null).map(([name]) => name)).toEqual(['Components']);
  });

  it("marks no section on a page below a section's link that is none of its pages", async () => {
    const sections = await sectionsAt('/blocks/unlisted');

    expect(sections.map(([, current]) => current)).toEqual([null, null, null]);
  });
});
