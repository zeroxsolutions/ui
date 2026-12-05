import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { ItemActions, ItemContent } from '@/registry/bases/base-ui/ui/item';

import '../../../../../test/docs-zone.css';
import { centreOf, touch } from '../../../../../test/pointer';

import {
  ClosableTab,
  ClosableTabCloseButton,
  ClosableTabList,
  ClosableTabTitle,
  ClosableTabTrigger,
} from './closable-tab';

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

/** One tab, alone in its strip. */
function Single(props: Parameters<typeof Tab>[0]) {
  return (
    <ClosableTabList aria-label="Open files">
      <Tab {...props} />
    </ClosableTabList>
  );
}

/** A strip of three tabs, `index.ts` on show unless `active` says otherwise, reporting the tab each activation picks. */
function Strip({ onActivate, active = 'index.ts' }: { onActivate: (name: string) => void; active?: string | null }) {
  return (
    <ClosableTabList aria-label="Open files">
      {['index.ts', 'page.tsx', 'styles.css'].map((name) => (
        <Tab key={name} name={name} active={name === active} onActivate={() => onActivate(name)} />
      ))}
    </ClosableTabList>
  );
}

/** A strip whose X closes its tab, with a button after it to show where the strip's one Tab stop ends. */
function ClosingStrip() {
  const [open, setOpen] = useState(['index.ts', 'page.tsx', 'styles.css']);
  return (
    <>
      <ClosableTabList aria-label="Open files">
        {open.map((name) => (
          <Tab
            key={name}
            name={name}
            active={name === 'index.ts'}
            onClose={() => setOpen((names) => names.filter((other) => other !== name))}
          />
        ))}
      </ClosableTabList>
      <button type="button">After the strip</button>
    </>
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
    await render(<Single dirty />);

    await expect.element(unsavedMark()).toBeVisible();

    await userEvent.hover(page.getByText('page.tsx'));
    await expect.element(unsavedMark()).not.toBeVisible();

    await userEvent.unhover(document.body);
    await expect.element(unsavedMark()).toBeVisible();
  });

  it('keeps the unsaved mark of a dirty tab while a finger is on it and after it lifts', async () => {
    await userEvent.unhover(document.body);
    await render(<Single dirty />);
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
    await render(<Single />);

    await expect.element(page.getByRole('button', { name: 'Close page.tsx' })).toBeVisible();
    await expect.element(unsavedMark()).not.toBeVisible();
  });

  it('closes without also activating the tab', async () => {
    const onClose = vi.fn();
    const onActivate = vi.fn();
    await render(<Single onClose={onClose} onActivate={onActivate} />);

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

  it('draws the strip as a tablist named by its label', async () => {
    await render(<Strip onActivate={() => {}} />);

    await expect.element(page.getByRole('tablist', { name: 'Open files' })).toBeVisible();
    expect(page.getByRole('tablist').getByRole('tab').all()).toHaveLength(3);
  });

  it('is one Tab stop, its close buttons none', async () => {
    await render(<ClosingStrip />);

    await userEvent.tab();
    await expect.element(page.getByRole('tab', { name: 'index.ts' })).toHaveFocus();
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'After the strip' })).toHaveFocus();
  });

  it('takes the keyboard in at the first tab while no tab is on show', async () => {
    await render(<Strip onActivate={() => {}} active={null} />);

    await userEvent.tab();
    await expect.element(page.getByRole('tab', { name: 'index.ts' })).toHaveFocus();
  });

  it('comes back to the tab the keyboard left it on', async () => {
    await render(<ClosingStrip />);

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    await expect.element(page.getByRole('tab', { name: 'page.tsx' })).toHaveFocus();
  });

  it('closes the focused tab with Delete and moves the focus to the tab after it, or before it at the end', async () => {
    await render(<ClosingStrip />);

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{Delete}');
    await expect.element(page.getByRole('tab', { name: 'page.tsx' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('tab', { name: 'styles.css' })).toHaveFocus();

    await userEvent.keyboard('{Delete}');
    await expect.element(page.getByRole('tab', { name: 'styles.css' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('tab', { name: 'index.ts' })).toHaveFocus();
  });

  it("moves the focus to a neighbouring tab when a tab's X takes it and closes the tab", async () => {
    await render(<ClosingStrip />);

    await userEvent.click(page.getByRole('button', { name: 'Close index.ts' }));
    await expect.element(page.getByRole('tab', { name: 'index.ts' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('tab', { name: 'page.tsx' })).toHaveFocus();
  });

  it('names its strip when a trigger is drawn outside one', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() =>
        renderToString(
          <ClosableTab>
            <ClosableTabTrigger />
          </ClosableTab>,
        ),
      ).toThrow('ClosableTabTrigger must be inside ClosableTabList');
    } finally {
      error.mockRestore();
    }
  });

  it('names the close button "Close" when the consumer gives no label', async () => {
    await render(
      <ClosableTabList aria-label="Open files">
        <ClosableTab>
          <ClosableTabCloseButton />
        </ClosableTab>
      </ClosableTabList>,
    );

    await expect.element(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
  });
});
