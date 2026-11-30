import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../test/nova-style.css';

import { drawingIn, expectPlaying, playMotion } from '../../../../test/motion';
import { ScrollableListDemo } from './scrollable-list-demo';

const removeClaude = () => page.getByRole('button', { name: 'Remove Claude Opus' });

/** Draws the demo in a style, whose controls have the size a reader presses on. */
function renderDemo() {
  return render(
    <div className="style-nova">
      <ScrollableListDemo />
    </div>,
  );
}

describe('ScrollableListDemo', () => {
  it('removes the row whose button is pressed, and no other', async () => {
    await renderDemo();

    await userEvent.click(removeClaude());

    await expect.element(page.getByText('Claude Opus', { exact: true })).not.toBeInTheDocument();
    await expect.element(page.getByText('GPT-4o', { exact: true })).toBeInTheDocument();
    await expect.element(page.getByText('Gemini Pro', { exact: true })).toBeInTheDocument();
  });

  it('hides the icon of a row button from assistive tech', async () => {
    await renderDemo();

    await expect.element(removeClaude().getByTestId('trash-icon')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws a placeholder in the place of each row while the list loads', async () => {
    await renderDemo();

    await userEvent.click(page.getByRole('button', { name: 'Show loading' }));

    await expect.poll(() => page.getByTestId('scrollable-list-demo-skeleton-item').elements()).toHaveLength(3);
    await expect.element(page.getByText('GPT-4o', { exact: true })).not.toBeInTheDocument();

    await userEvent.click(page.getByRole('button', { name: 'Show models' }));

    await expect.element(page.getByText('GPT-4o', { exact: true })).toBeInTheDocument();
    await expect.element(page.getByTestId('scrollable-list-demo-skeleton-item')).not.toBeInTheDocument();
  });
});

describe('ScrollableListDemo row button', () => {
  playMotion();

  it('plays the trash while the pointer is on it', async () => {
    await renderDemo();
    const rest = drawingIn(removeClaude().element());

    await userEvent.hover(removeClaude());

    await expectPlaying(removeClaude().element(), rest);
  });

  it('plays the trash while it has the focus', async () => {
    await renderDemo();
    const rest = drawingIn(removeClaude().element());
    await userEvent.click(page.getByRole('switch', { name: 'Enable Claude Opus' }));

    await userEvent.tab();

    await expect.element(removeClaude()).toHaveFocus();
    await expectPlaying(removeClaude().element(), rest);
  });
});
