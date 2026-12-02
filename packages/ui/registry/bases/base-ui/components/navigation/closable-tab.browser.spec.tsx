import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { ItemActions, ItemContent } from '@/registry/bases/base-ui/ui/item';

import '../../../../../test/visual.css';
import { centreOf, touch } from '../../../../../test/pointer';

import { ClosableTab, ClosableTabCloseButton, ClosableTabTitle, ClosableTabTrigger } from './closable-tab';

function Tab({
  name = 'page.tsx',
  active,
  dirty,
  onClose,
  onActivate,
}: {
  name?: string;
  active?: boolean;
  dirty?: boolean;
  onClose?: () => void;
  onActivate?: () => void;
}) {
  return (
    <ClosableTab active={active} dirty={dirty}>
      <ClosableTabTrigger onClick={onActivate}>
        <ItemContent>
          <ClosableTabTitle>{name}</ClosableTabTitle>
        </ItemContent>
      </ClosableTabTrigger>
      <ItemActions>
        <ClosableTabCloseButton aria-label={`Close ${name}`} onClick={onClose} />
      </ItemActions>
    </ClosableTab>
  );
}

/** A strip of three tabs, `index.ts` on show, reporting the tab each activation picks. */
function Strip({ onActivate }: { onActivate: (name: string) => void }) {
  return (
    <div role="tablist" aria-label="Open files">
      {['index.ts', 'page.tsx', 'styles.css'].map((name) => (
        <Tab key={name} name={name} active={name === 'index.ts'} onActivate={() => onActivate(name)} />
      ))}
    </div>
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

  it('tells which tab of the strip is on show', async () => {
    await render(<Strip onActivate={() => {}} />);

    await expect.element(page.getByRole('tab', { name: 'index.ts', selected: true })).toBeVisible();
    await expect.element(page.getByRole('tab', { name: 'page.tsx', selected: false })).toBeVisible();
  });

  it('takes the keyboard into the strip at the tab on show and moves along it with the arrow keys', async () => {
    await render(<Strip onActivate={() => {}} />);

    await userEvent.tab();
    await expect.element(page.getByRole('tab', { name: 'index.ts' })).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('tab', { name: 'page.tsx' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(page.getByRole('tab', { name: 'styles.css' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('tab', { name: 'index.ts' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(page.getByRole('tab', { name: 'styles.css' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(page.getByRole('tab', { name: 'index.ts' })).toHaveFocus();
  });

  it('activates the focused tab with Enter or Space, not by moving onto it', async () => {
    const onActivate = vi.fn();
    await render(<Strip onActivate={onActivate} />);

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(onActivate).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    expect(onActivate).toHaveBeenLastCalledWith('page.tsx');
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard(' ');
    expect(onActivate).toHaveBeenLastCalledWith('styles.css');
    expect(onActivate).toHaveBeenCalledTimes(2);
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
