import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../test/nova-style.css';

import { drawingIn, expectPlaying, playMotion } from '../../../../test/motion';
import { ScrollableListDemo } from './scrollable-list-demo';

const remove = (title: string) => page.getByRole('button', { name: `Remove ${title}` });
const removeClaude = () => remove('Claude Opus');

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

  it('moves the focus to the remove button of the next row', async () => {
    await renderDemo();

    await userEvent.click(removeClaude());

    await expect.element(remove('Gemini Pro')).toHaveFocus();
  });

  it('moves the focus to the remove button of the previous row once the last is removed', async () => {
    await renderDemo();

    await userEvent.click(remove('Gemini Pro'));

    await expect.element(removeClaude()).toHaveFocus();
  });

  it('moves the focus to the title once the only row is removed, by keyboard alone', async () => {
    await renderDemo();
    await userEvent.click(remove('GPT-4o'));
    await userEvent.keyboard('{Enter}{Enter}');

    await expect.element(page.getByRole('heading', { name: 'Models' })).toHaveFocus();
  });

  it('counts its rows in words, and says when none is left', async () => {
    await renderDemo();
    const status = page.getByRole('status');
    await expect.element(status).toHaveTextContent(/^3 models$/);

    await userEvent.click(remove('GPT-4o'));
    await userEvent.click(removeClaude());
    await expect.element(status).toHaveTextContent(/^1 model$/);
    await expect.element(page.getByText('No models')).not.toBeInTheDocument();

    await userEvent.click(remove('Gemini Pro'));
    await expect.element(status).toHaveTextContent(/^0 models$/);
    await expect.element(page.getByText('No models')).toBeVisible();
  });

  it('is busy and says that it loads, for as long as it does', async () => {
    await renderDemo();
    const status = page.getByRole('status');
    const content = page.getByTestId('scrollable-list-content');
    await expect.element(content).toHaveAttribute('aria-busy', 'false');

    await userEvent.click(page.getByRole('button', { name: 'Show loading' }));
    await expect.element(status).toHaveTextContent(/^Loading models$/);
    await expect.element(content).toHaveAttribute('aria-busy', 'true');

    await userEvent.click(page.getByRole('button', { name: 'Show models' }));
    await expect.element(status).toHaveTextContent(/^3 models$/);
    await expect.element(content).toHaveAttribute('aria-busy', 'false');
  });

  it('draws the placeholders of a list that loads with no row left', async () => {
    await renderDemo();
    await userEvent.click(remove('GPT-4o'));
    await userEvent.click(removeClaude());
    await userEvent.click(remove('Gemini Pro'));

    await userEvent.click(page.getByRole('button', { name: 'Show loading' }));

    await expect.poll(() => page.getByTestId('scrollable-list-demo-skeleton-item').elements()).toHaveLength(3);
    await expect.element(page.getByText('No models')).not.toBeInTheDocument();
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
