import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../test/docs-zone.css';
import { TestHost } from '../../../test/test-host';

import { SiteDocs } from './site-docs';
import { SiteLayout, SiteLayoutMain } from './site-layout';

const groups = [{ name: 'Get started', pages: [{ name: 'Installation', url: '/docs/installation' }] }];

describe('SiteDocs', () => {
  const { innerWidth, innerHeight } = window;
  afterEach(async () => {
    document.documentElement.classList.remove('style-nova');
    await page.viewport(innerWidth, innerHeight);
  });

  it('draws the sidebar as wide as its column', async () => {
    document.documentElement.classList.add('style-nova');
    await page.viewport(1280, 800);
    await render(
      <TestHost pathname="/docs/installation">
        <SiteLayout>
          <SiteLayoutMain>
            <SiteDocs groups={groups}>
              <p>Installation</p>
            </SiteDocs>
          </SiteLayoutMain>
        </SiteLayout>
      </TestHost>,
    );

    const column = document.querySelector('[data-slot=three-column-layout-sidebar]')!.getBoundingClientRect();
    const sidebar = document.querySelector('[data-slot=site-sidebar]')!.getBoundingClientRect();
    expect(column.width).toBeGreaterThan(0);
    expect(sidebar.width).toBeCloseTo(column.width, 0);
  });
});
