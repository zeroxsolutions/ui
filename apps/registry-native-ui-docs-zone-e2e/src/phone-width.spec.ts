import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

const PHONES = [320, 360, 375, 390];
const PAGES = [
  '/native',
  '/native/docs',
  '/native/components/uniwind/button',
  '/native/blocks/nativewind',
  '/native/icons/nativewind',
];

// The native site is drawn in Nova whatever style is asked for.
test('every page fits a phone, the header in reach on it', async ({ page }) => {
  // A load per page, then every phone's width of it, outruns the default deadline.
  test.setTimeout(120_000);
  for (const path of PAGES) {
    await page.goto(path);
    await waitForHydration(page);
    // An overflow the style or its fonts bring would come after the first measure.
    await expect(page.locator('html')).toHaveClass(/(^|\s)style-nova(\s|$)/);
    await page.evaluate('document.fonts.ready.then(() => undefined)');
    const header = page.getByRole('banner');
    for (const width of PHONES) {
      await page.setViewportSize({ width, height: 800 });
      // As text, since the spec compiles without the DOM's types.
      await expect
        .poll(() => page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'), {
          message: `${path} scrolls sideways at ${width}`,
        })
        .toBe(0);
      for (const control of [
        header.getByRole('link', { name: 'ZUI', exact: true }),
        header.getByRole('button', { name: 'Menu' }),
        header.getByRole('link', { name: 'Web', exact: true }),
        header.getByRole('link', { name: 'Native', exact: true }),
        header.getByRole('button', { name: 'Search documentation' }).filter({ visible: true }),
        header.getByRole('button', { name: 'Toggle theme' }),
      ]) {
        await expect(control, `${path} at ${width}`).toBeInViewport({ ratio: 0.99 });
      }
    }
  }
});
