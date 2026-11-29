import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

const STYLES = ['nova', 'luma', 'lyra', 'maia', 'mira', 'rhea', 'sera', 'vega'];
const PHONES = [320, 360, 375, 390];
const PAGES = [
  '/docs/editor',
  '/docs/editor/document-editor',
  '/docs/editor/email-editor',
  '/docs/editor/editor-table-of-contents',
];

test('every page fits a phone, the header in reach on it, in every style', async ({ page }) => {
  // A load per page and style, then every phone's width of it, outruns the default deadline.
  test.setTimeout(720_000);
  for (const path of PAGES) {
    for (const style of STYLES) {
      await page.goto(`${path}?style=${style}`);
      await waitForHydration(page);
      // An overflow the style or its fonts bring would come after the first measure.
      await expect(page.locator('html')).toHaveClass(new RegExp(`(^|\\s)style-${style}(\\s|$)`));
      await page.evaluate('document.fonts.ready.then(() => undefined)');
      const header = page.getByRole('banner');
      for (const width of PHONES) {
        await page.setViewportSize({ width, height: 800 });
        // As text, since the spec compiles without the DOM's types.
        await expect
          .poll(() => page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'), {
            message: `${path} scrolls sideways in ${style} at ${width}`,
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
          await expect(control, `${path} in ${style} at ${width}`).toBeInViewport({ ratio: 0.99 });
        }
      }
    }
  }
});
