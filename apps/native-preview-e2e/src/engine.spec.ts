import { expect, test } from '@playwright/test';

import { DRAWN, openDemo } from './test/preview';

/** The folder each styling engine's export is served from, as the scripts a page runs name it. */
const EXPORT_FOLDERS: Record<string, string> = {
  nativewind: '/native-preview/',
  uniwind: '/native-preview-uniwind/',
};

test("a demo runs the scripts of its project's engine's export", async ({ page }) => {
  const folder = EXPORT_FOLDERS[String(test.info().project.metadata['engine'])];

  await openDemo(page, 'button-demo');
  await expect(page.getByRole('button').first()).toBeVisible(DRAWN);

  const scripts = await page.evaluate(() =>
    performance.getEntriesByType('resource').flatMap((entry) => (entry.name.endsWith('.js') ? [entry.name] : [])),
  );
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter((script) => !new URL(script).pathname.startsWith(folder))).toEqual([]);
});
