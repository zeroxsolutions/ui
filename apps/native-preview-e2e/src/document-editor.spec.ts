import { expect, test } from '@playwright/test';

import { DRAWN, openDemo } from './test/preview';

test("typing in the content reaches the host's onChange", async ({ page }) => {
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);

  await textbox.click();
  await page.keyboard.type('one two three');

  await expect(page.getByText('3 words')).toBeVisible();
});
