import { expect } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { centreOf, glide, pressAt, type Point } from './pointer';

/** The tooltip drawn on the page, the one named `name` where the focus and the pointer hold one each. */
export const tooltip = (name?: string): Locator => {
  const drawn = page.getByTestId('editor-tooltip-content');
  return name === undefined ? drawn : drawn.filter({ hasText: name });
};

/** Hovers `control` and waits for the tooltip named `name`; answers where the pointer then is. */
export async function openTooltipOf(control: Locator, name?: string): Promise<Point> {
  await userEvent.hover(control);
  await expect.element(tooltip(name)).toBeVisible();
  return centreOf(control.element());
}

/** Resolves once the tooltip is drawn where it stays: two frames in a row find it in the same place. */
export async function placed(name?: string): Promise<void> {
  let last = '';
  await expect
    .poll(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const seen = JSON.stringify(tooltip(name).element().getBoundingClientRect());
      const still = seen === last;
      last = seen;
      return still;
    })
    .toBe(true);
}

/** Hovers `control` and moves the pointer onto the tooltip this opens, across the gap; answers the tooltip's centre. */
export async function moveOntoTooltipOf(control: Locator, name?: string): Promise<Point> {
  const from = await openTooltipOf(control, name);
  await placed(name);
  const to = centreOf(tooltip(name).element());
  await glide(from, to);
  return to;
}

/** Hovers `control`, moves the pointer onto the tooltip this opens, and clicks it there. */
export async function clickTooltipOf(control: Locator): Promise<void> {
  const to = await moveOntoTooltipOf(control);
  await expect.element(tooltip()).toBeVisible();
  await pressAt(to);
}
