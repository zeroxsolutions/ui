import { expect, test } from '@playwright/test';

import { DRAWN, openDemo, tabTo } from './test/preview';

test('the arrow keys resize a focused handle by its step, and Enter toggles its panel', async ({ page }) => {
  await openDemo(page, 'width-handle-demo');
  const handle = page.getByRole('separator', { name: 'Resize panel' });
  await expect(handle).toBeVisible(DRAWN);
  await tabTo(page, handle);
  await expect(handle).toHaveAttribute('aria-valuenow', '160');

  await page.keyboard.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '170');
  await page.keyboard.press('ArrowLeft');
  await expect(handle).toHaveAttribute('aria-valuenow', '160');
  await page.keyboard.press('Enter');
  await expect(handle).toHaveAttribute('aria-valuenow', (await handle.getAttribute('aria-valuemin')) ?? '');
});
