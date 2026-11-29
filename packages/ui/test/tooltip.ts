import { expect, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { centreOf, mouse } from './pointer';

/** How many moves carry the pointer from a control onto its tooltip, so it never leaves both, as a hand's does not. */
const STEPS = 10;

/** Hovers `control`, moves the pointer onto the tooltip this opens, and clicks it there. */
export async function clickTooltipOf(control: Locator): Promise<void> {
  await userEvent.hover(control);
  const tooltip = page.getByTestId('tooltip-content');
  await expect.element(tooltip).toBeVisible();
  const from = centreOf(control.element());
  const to = centreOf(tooltip.element());
  for (let step = 1; step <= STEPS; step += 1) {
    await mouse('move', {
      x: from.x + ((to.x - from.x) * step) / STEPS,
      y: from.y + ((to.y - from.y) * step) / STEPS,
    });
  }
  await vi.waitFor(() => {
    const hit = document.elementFromPoint(to.x, to.y);
    if (!hit || !tooltip.element().contains(hit)) throw new Error('the tooltip is not under the pointer');
  });
  await mouse('press', to);
  await mouse('release', to);
}
