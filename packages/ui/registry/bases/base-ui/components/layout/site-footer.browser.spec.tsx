import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  it("is the page's footer, holding the words a host gives it", async () => {
    await render(
      <SiteFooter>
        Built by the crew of <a href="https://example.com">Harbor</a>.
      </SiteFooter>,
    );

    const footer = page.getByRole('contentinfo');
    await expect.element(footer).toHaveTextContent('Built by the crew of Harbor.');
    await expect.element(footer.getByRole('link', { name: 'Harbor' })).toBeVisible();
  });
});
