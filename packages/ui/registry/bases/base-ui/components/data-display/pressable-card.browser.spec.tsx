import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { CardFooter, CardHeader, CardTitle } from '@/registry/bases/base-ui/ui/card';
import {
  PressableCard,
  PressableCardAction,
  PressableCardDescription,
  PressableCardLabel,
  PressableCardTrigger,
} from './pressable-card';

describe('PressableCard', () => {
  it('is reached with Tab and pressed with Enter', async () => {
    const onPressCard = vi.fn();
    await render(
      <PressableCard>
        <CardHeader>
          <CardTitle>Team plan</CardTitle>
        </CardHeader>
        <PressableCardTrigger aria-label="Choose Team plan" onClick={onPressCard} />
      </PressableCard>,
    );

    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Choose Team plan' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    expect(onPressCard).toHaveBeenCalledTimes(1);
  });

  it('lets a pointer reach an action over the card without pressing the card', async () => {
    const onPressCard = vi.fn();
    const onAction = vi.fn();
    await render(
      <PressableCard>
        <CardFooter>
          <PressableCardAction>
            <button type="button" onClick={onAction}>
              toggle
            </button>
          </PressableCardAction>
        </CardFooter>
        <PressableCardTrigger aria-label="Choose Team plan" onClick={onPressCard} />
      </PressableCard>,
    );

    await userEvent.click(page.getByRole('button', { name: 'toggle' }), { timeout: 2000 });

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onPressCard).not.toHaveBeenCalled();
  });

  it('draws a status dot before a label given a tone, and none before one given no tone', async () => {
    await render(
      <PressableCard>
        <CardFooter>
          <PressableCardLabel tone="busy">Payment failed</PressableCardLabel>
          <PressableCardLabel>5 seats</PressableCardLabel>
        </CardFooter>
      </PressableCard>,
    );

    await expect.element(page.getByText('Payment failed')).toBeVisible();
    const dots = page.getByTestId('status-indicator').all();
    expect(dots).toHaveLength(1);
    expect(page.getByText('Payment failed').element().parentElement?.contains(dots[0].element())).toBe(true);
  });

  it('renders the composed header and description', async () => {
    await render(
      <PressableCard>
        <CardHeader>
          <CardTitle>Custom plan</CardTitle>
          <PressableCardDescription>Priced per seat</PressableCardDescription>
        </CardHeader>
      </PressableCard>,
    );

    await expect.element(page.getByText('Custom plan')).toBeVisible();
    await expect.element(page.getByText('Priced per seat')).toBeVisible();
  });
});
