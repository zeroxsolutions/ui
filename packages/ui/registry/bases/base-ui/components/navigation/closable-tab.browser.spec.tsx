import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { ItemActions, ItemContent } from '@/registry/bases/base-ui/ui/item';

import '../../../../../test/visual.css';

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

  it('shows the unsaved mark in the close button of a dirty tab until the pointer is on the tab', async () => {
    await userEvent.unhover(document.body);
    await render(<Tab dirty />);

    await expect.element(unsavedMark()).toBeVisible();

    await userEvent.hover(page.getByText('page.tsx'));
    // The mark gives way only on a pointer that can hover, while it is over the tab; each is asserted on its own so a
    // runner that lacks one fails naming it.
    expect(matchMedia('(hover: hover)').matches).toBe(true);
    await expect.poll(() => page.getByTestId('closable-tab').element().matches(':hover')).toBe(true);
    await expect.element(unsavedMark()).not.toBeVisible();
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
