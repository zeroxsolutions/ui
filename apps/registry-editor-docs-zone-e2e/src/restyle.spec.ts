import { type Browser, type Page } from '@playwright/test';

import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

/** How many elements each pass over the page's styles recomputed while `act` ran. */
async function stylePasses(browser: Browser, page: Page, act: () => Promise<void>): Promise<number[]> {
  await browser.startTracing(page, { categories: ['devtools.timeline'] });
  await act();
  const trace = JSON.parse((await browser.stopTracing()).toString()) as {
    traceEvents: { name: string; args: { elementCount?: number } }[];
  };
  const passes = trace.traceEvents.flatMap(({ name, args }) =>
    name === 'UpdateLayoutTree' && args.elementCount !== undefined ? [args.elementCount] : [],
  );
  // With no pass read, the count below would pass having looked at nothing.
  expect(passes.length, 'style passes in the trace').toBeGreaterThan(0);
  return passes;
}

test.skip(({ browserName }) => browserName !== 'chromium', 'only Chromium reports what a style pass recomputed');

test('an edit in the email editor restyles the part of the page it changes', async ({ browser, page }) => {
  await page.goto('/docs/editor/email-editor');
  await waitForHydration(page);
  const editor = page.getByRole('textbox', { name: 'Email body' }).first();
  await editor.getByText('plan is ready.').click();
  await page.keyboard.press('End');
  const paragraphs = editor.getByRole('paragraph');
  const before = await paragraphs.count();

  const passes = await stylePasses(browser, page, async () => {
    await page.keyboard.press('Enter');
    await page.keyboard.type('One more line');
    await expect(editor.getByText('One more line')).toBeVisible();
    await expect(paragraphs).toHaveCount(before + 1);
  });

  expect(Math.max(...passes)).toBeLessThan((await page.locator('*').count()) / 2);
});

test("the email editor opens on a host's page without restyling all of itself for each part", async ({
  browser,
  page,
}) => {
  const passes = await stylePasses(browser, page, async () => {
    await page.goto('/docs/editor/view/email-editor-demo');
    await expect(page.getByRole('textbox', { name: 'Email body' }).getByText('plan is ready.')).toBeVisible();
  });

  const restyled = passes.reduce((total, pass) => total + pass, 0);
  // Each of the editor's parts is mounted and measured by itself, so a rule such as `.tiptap:has(x) p` restyles the
  // whole editor once per part. Drawing the page takes a few passes over all of it.
  expect(restyled).toBeLessThan((await page.locator('*').count()) * 8);
});
