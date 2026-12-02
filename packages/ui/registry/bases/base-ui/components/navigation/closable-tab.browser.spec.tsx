import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { ItemActions, ItemContent } from '@/registry/bases/base-ui/ui/item';

import '../../../../../test/visual.css';
import { centreOf, touch } from '../../../../../test/pointer';

import { ClosableTab, ClosableTabCloseButton, ClosableTabTitle } from './closable-tab';

function Tab({ dirty, onClose, onActivate }: { dirty?: boolean; onClose?: () => void; onActivate?: () => void }) {
  return (
    <ClosableTab dirty={dirty} onClick={onActivate}>
      <ItemContent>
        <ClosableTabTitle>page.tsx</ClosableTabTitle>
      </ItemContent>
      <ItemActions>
        <ClosableTabCloseButton aria-label="Close page.tsx" onClick={onClose} />
      </ItemActions>
    </ClosableTab>
  );
}

const unsavedMark = () =>
  page
    .getByRole('button', { name: 'Close page.tsx' })
    .getByRole('img', { name: 'Unsaved changes', includeHidden: true });

describe('ClosableTab', () => {
  // The unsaved mark is as large as a style draws it.
  beforeAll(() => document.documentElement.classList.add('style-nova'));
  afterAll(() => document.documentElement.classList.remove('style-nova'));

  it('shows the X in place of the unsaved mark while a mouse is on a dirty tab', async () => {
    await userEvent.unhover(document.body);
    await render(<Tab dirty />);

    await expect.element(unsavedMark()).toBeVisible();

    await userEvent.hover(page.getByText('page.tsx'));
    await expect.element(unsavedMark()).not.toBeVisible();

    await userEvent.unhover(document.body);
    await expect.element(unsavedMark()).toBeVisible();
  });

  it('keeps the unsaved mark of a dirty tab while a finger is on it and after it lifts', async () => {
    await userEvent.unhover(document.body);
    await render(<Tab dirty />);
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    try {
      const title = centreOf(page.getByText('page.tsx').element());
      await touch('start', title);
      await expect.element(unsavedMark()).toBeVisible();

      await touch('end', title);
      await expect.element(unsavedMark()).toBeVisible();
    } finally {
      await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
    }
  });

  it('shows no unsaved mark on a clean tab', async () => {
    await userEvent.unhover(document.body);
    await render(<Tab />);

    await expect.element(page.getByRole('button', { name: 'Close page.tsx' })).toBeVisible();
    await expect.element(unsavedMark()).not.toBeVisible();
  });

  it('closes without also activating the tab', async () => {
    const onClose = vi.fn();
    const onActivate = vi.fn();
    await render(<Tab onClose={onClose} onActivate={onActivate} />);

    await userEvent.click(page.getByRole('button', { name: 'Close page.tsx' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('names the close button "Close" when the consumer gives no label', async () => {
    await render(
      <ClosableTab>
        <ClosableTabCloseButton />
      </ClosableTab>,
    );

    await expect.element(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
  });
});
