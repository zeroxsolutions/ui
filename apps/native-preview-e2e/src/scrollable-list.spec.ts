import { expect, test } from '@playwright/test';

import { DRAWN, openDemo } from './test/preview';

test("removing a row moves the focus to the next row's button, else the previous row's, else the title", async ({
  page,
}) => {
  await openDemo(page, 'scrollable-list-demo');
  const remove = (title: string) => page.getByRole('button', { name: `Remove ${title}` });

  await remove('Claude Opus').click(DRAWN);
  await expect(remove('Gemini Pro')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(remove('GPT-4o')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Models' })).toBeFocused();
  await expect(page.getByText('No models')).toBeVisible();
});
