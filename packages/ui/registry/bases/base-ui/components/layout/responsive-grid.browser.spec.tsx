import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { ResponsiveGrid } from './responsive-grid';

describe('ResponsiveGrid', () => {
  it('draws the controls composed in it, each within reach of a pointer, and no other', async () => {
    const onPick = vi.fn();
    await render(
      <ResponsiveGrid>
        {['Starter', 'Team'].map((name) => (
          <button key={name} type="button" onClick={() => onPick(name)}>
            {name}
          </button>
        ))}
      </ResponsiveGrid>,
    );
    expect(page.getByRole('button').elements()).toHaveLength(2);

    await userEvent.click(page.getByRole('button', { name: 'Team' }), { timeout: 3_000 });

    expect(onPick).toHaveBeenCalledExactlyOnceWith('Team');
  });
});
