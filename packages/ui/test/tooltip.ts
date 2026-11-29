import { expect } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { centreOf, glide, pressAt, type Point } from './pointer';

/** The tooltip drawn on the page, whichever control it names. */
export const tooltip = (): Locator => page.getByTestId('editor-tooltip-content');

/** Hovers `control` and waits for the tooltip named `name`; answers where the pointer then is. */
export async function openTooltipOf(control: Locator, name?: string): Promise<Point> {
  await userEvent.hover(control);
  if (name === undefined) await expect.element(tooltip()).toBeVisible();
  else await expect.element(tooltip()).toHaveTextContent(name);
  return centreOf(control.element());
}

/** Resolves once the tooltip is drawn where it stays: two frames in a row find it in the same place. */
async function placed(): Promise<void> {
  let last = '';
  await expect
    .poll(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const seen = JSON.stringify(tooltip().element().getBoundingClientRect());
      const still = seen === last;
      last = seen;
      return still;
    })
    .toBe(true);
}

/** Hovers `control` and moves the pointer onto the tooltip this opens, across the gap; answers the tooltip's centre. */
export async function moveOntoTooltipOf(control: Locator, name?: string): Promise<Point> {
  const from = await openTooltipOf(control, name);
  await placed();
  const to = centreOf(tooltip().element());
  await glide(from, to);
  return to;
}

/** Hovers `control`, moves the pointer onto the tooltip this opens, and clicks it there. */
export async function clickTooltipOf(control: Locator): Promise<void> {
  const to = await moveOntoTooltipOf(control);
  await expect.element(tooltip()).toBeVisible();
  await pressAt(to);
}
