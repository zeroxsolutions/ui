import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { SidebarProvider } from '../../../../registry/bases/base-ui/ui/sidebar';
import { TestHost } from '../../../test/test-host';

import { SiteSidebar } from './site-sidebar';

describe('SiteSidebar', () => {
  it("lists the groups it is given above the docs' own, the page being read marked", async () => {
    await render(
      <TestHost pathname="/docs/installation">
        <SidebarProvider>
          <SiteSidebar
            groups={[
              { pages: [{ name: 'Installation', url: '/docs/installation' }] },
              { name: 'Components', pages: [{ name: 'Button', url: '/docs/components/button' }] },
            ]}
          >
            <a href="/blocks">Blocks</a>
          </SiteSidebar>
        </SidebarProvider>
      </TestHost>,
    );

    const links = page.getByRole('navigation', { name: 'Docs' }).getByRole('link');
    await expect
      .poll(() => links.elements().map((each) => [each.textContent, each.getAttribute('aria-current')]))
      .toEqual([
        ['Blocks', null],
        ['Installation', 'page'],
        ['Button', null],
      ]);
  });
});
