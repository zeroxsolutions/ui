import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { SiteLayout, SiteLayoutMain } from './site-layout';

describe('SiteLayout', () => {
  it('leaves Ctrl+B and Cmd+B to a field on a page that draws no sidebar', async () => {
    const prevented: boolean[] = [];
    const record = (event: KeyboardEvent) => {
      if (event.key === 'b') prevented.push(event.defaultPrevented);
    };
    await render(
      <SiteLayout>
        <SiteLayoutMain>
          <input aria-label="Notes" />
        </SiteLayoutMain>
      </SiteLayout>,
    );
    window.addEventListener('keydown', record);
    try {
      await userEvent.click(page.getByRole('textbox', { name: 'Notes' }));
      await userEvent.keyboard('{Control>}b{/Control}{Meta>}b{/Meta}');
    } finally {
      window.removeEventListener('keydown', record);
    }

    expect(prevented).toEqual([false, false]);
  });
});
