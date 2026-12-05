import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { SidebarProvider, SidebarTrigger } from '@/registry/bases/base-ui/ui/sidebar';

import {
  ThreeColumnLayout,
  ThreeColumnLayoutAside,
  ThreeColumnLayoutMain,
  ThreeColumnLayoutSidebar,
} from './three-column-layout';

afterEach(() => page.viewport(414, 896));

const layout = (
  <ThreeColumnLayout>
    <ThreeColumnLayoutSidebar>Pages</ThreeColumnLayoutSidebar>
    <ThreeColumnLayoutMain>Page</ThreeColumnLayoutMain>
    <ThreeColumnLayoutAside>Headings</ThreeColumnLayoutAside>
  </ThreeColumnLayout>
);

describe('ThreeColumnLayout', () => {
  it.each([
    { width: 375, shown: ['Page'], hidden: ['Pages', 'Headings'] },
    { width: 1100, shown: ['Pages', 'Page'], hidden: ['Headings'] },
    { width: 1400, shown: ['Pages', 'Page', 'Headings'], hidden: [] },
  ])('shows $shown at $width', async ({ width, shown, hidden }) => {
    await page.viewport(width, 800);
    await render(layout);

    for (const column of shown) await expect.element(page.getByText(column, { exact: true })).toBeVisible();
    for (const column of hidden) await expect.element(page.getByText(column, { exact: true })).not.toBeVisible();
  });

  it("leaves the sidebar to the page's own provider", async () => {
    await page.viewport(1100, 800);
    const onOpenChange = vi.fn();
    await render(
      <SidebarProvider onOpenChange={onOpenChange}>
        <ThreeColumnLayout>
          <ThreeColumnLayoutMain>
            <SidebarTrigger />
          </ThreeColumnLayoutMain>
        </ThreeColumnLayout>
      </SidebarProvider>,
    );

    await userEvent.click(page.getByRole('button', { name: 'Toggle Sidebar' }));

    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });
});
