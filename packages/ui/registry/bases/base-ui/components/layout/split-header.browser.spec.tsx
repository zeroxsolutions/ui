import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TestHost } from '../../../../../src/test/test-host';

import { SplitHeader, SplitHeaderActions, SplitHeaderBrand, SplitHeaderNav } from './split-header';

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
