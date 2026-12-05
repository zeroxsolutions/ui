import { expect, test } from '@playwright/test';

import { DRAWN, openDemo, tabTo } from './test/preview';

test('the arrow keys move the focus between rows, and Enter selects the focused one', async ({ page }) => {
  await openDemo(page, 'file-tree-demo');
  const index = page.getByRole('treeitem', { name: 'index.ts' });
  const util = page.getByRole('treeitem', { name: 'util.ts' });
  await expect(index).toBeVisible(DRAWN);
  await tabTo(page, index);

  await page.keyboard.press('ArrowDown');
  await expect(util).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(util).toHaveAttribute('aria-selected', 'true');
  await expect(index).toHaveAttribute('aria-selected', 'false');
});
