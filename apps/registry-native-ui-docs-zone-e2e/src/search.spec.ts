import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

test("a native page's search finds native text and keeps the page's engine", async ({ page }) => {
  await page.goto('/native/components/uniwind/button');

  await waitForHydration(page);
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('combobox').fill('nativeID');
  const results = page.getByRole('group', { name: 'Search results' });
  await expect(results.getByRole('option').first()).toBeVisible();
  await results.getByRole('option').first().click();

  // The page searched from matches the pattern below as well, so the move is waited for first.
  await expect(page).not.toHaveURL('/native/components/uniwind/button');
  await expect(page).toHaveURL(/\/native\/components\/uniwind\/[a-z-]+(#.*)?$/);
});

test('a native search finds an item by a word of its line in the components list', async ({ page }) => {
  await page.goto('/native/components/uniwind/button');

  await waitForHydration(page);
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('combobox').fill('paging');
  await page.getByRole('option', { name: /with paging and view options/ }).click();

  await expect(page).toHaveURL(/\/native\/components\/uniwind\/data-table$/);
});
