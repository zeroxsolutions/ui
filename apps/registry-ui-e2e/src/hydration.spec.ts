import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

// A page is rendered once at build, with no query, so a page opened with `?style=` is where what the
// browser reads first differs from what the server drew.
const PAGES = ['/docs/installation?style=luma'];

// React names a mismatch in full in development and only by its number, 418 or 425, in production.
const HYDRATION_ERROR = /hydrat|Minified React error #4(18|25)/i;

for (const path of PAGES) {
  test(`${path} hydrates without a mismatch`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(path);
    await waitForHydration(page);
    // The picker draws what only the browser reads, the URL's style, inside a boundary that may hydrate after the
    // page; a press on it hydrates it first.
    await page.getByRole('button', { name: /^Style/ }).click();
    await expect(page.getByRole('menu')).toBeVisible();

    expect(errors.filter((error) => HYDRATION_ERROR.test(error))).toEqual([]);
  });
}

test('a twin page opened on React Native and Uniwind hydrates to those tabs, without a mismatch', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/docs/components/base/status-indicator?platform=react-native&engine=uniwind');
  await waitForHydration(page);
  // In production React patches no attribute that differs from the server's, so a mismatch logs nothing: it
  // leaves the React Native panel hidden under its selected tab, and the engine tabs inside it out of reach.
  await expect(page.getByRole('tab', { name: 'React Native', exact: true }).first()).toHaveAttribute(
    'aria-selected',
    'true',
  );

  expect(errors.filter((error) => HYDRATION_ERROR.test(error))).toEqual([]);
  await expect(page.getByRole('tab', { name: 'Uniwind', exact: true })).toHaveAttribute('aria-selected', 'true');
});
