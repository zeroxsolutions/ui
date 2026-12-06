import { vi } from 'vitest';
import { page } from 'vitest/browser';

/** The whole of `element`, or all but a subpixel of it, shows in `root` inside its side paddings. */
async function showsWithin(root: Element, element: Element): Promise<boolean> {
  const { paddingLeft, paddingRight } = getComputedStyle(root);
  const ratio = await new Promise<number>((resolve) => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        observer.disconnect();
        resolve(entry?.intersectionRatio ?? 0);
      },
      { root, rootMargin: `0px -${paddingRight} 0px -${paddingLeft}` },
    );
    observer.observe(element);
  });
  return ratio >= 0.98;
}

/** Whether a press anywhere along the middle of `element` lands on it. */
function takesPress(element: Element): boolean {
  const { left, width, top, height } = element.getBoundingClientRect();
  return [2, width * 0.25, width * 0.5, width * 0.75, width - 2].every((x) =>
    element.contains(document.elementFromPoint(left + x, top + height / 2)),
  );
}

/** Resolves once the page is laid out `width` wide, which the viewport's own command does not wait for. */
async function layOutAt(width: number): Promise<void> {
  await page.viewport(width, 800);
  await vi.waitFor(() => {
    if (window.innerWidth !== width) throw new Error(`the page is still ${window.innerWidth} wide`);
  });
  await new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
}

/** The links and buttons of `root` that are drawn. */
function drawnControls(root: Element): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('a, button')].filter((each) => each.checkVisibility());
}

/**
 * What is wrong in `row` as it is laid out now, none where every control drawn in it takes a press and shows inside its
 * paddings, and the page does not scroll sideways.
 */
async function outOfReach(row: Element): Promise<string[]> {
  const wrong: string[] = [];
  for (const control of drawnControls(row)) {
    const name = control.textContent || control.ariaLabel;
    if (!takesPress(control)) wrong.push(`${name} is covered`);
    if (!(await showsWithin(row, control))) wrong.push(`${name} leaves the row`);
  }
  const page = document.documentElement;
  if (page.scrollWidth > page.clientWidth) wrong.push('the page scrolls sideways');
  return wrong;
}

export { drawnControls, layOutAt, outOfReach };
