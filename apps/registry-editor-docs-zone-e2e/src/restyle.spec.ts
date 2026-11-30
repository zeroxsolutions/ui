import { type Browser, type Page } from '@playwright/test';

import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

/** The most elements any one pass over the page's styles recomputed while `act` ran. */
async function mostRestyled(browser: Browser, page: Page, act: () => Promise<void>): Promise<number> {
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
  return Math.max(...passes);
}

test('an edit in the email editor restyles the part of the page it changes', async ({ browser, browserName, page }) => {
  test.skip(browserName !== 'chromium', 'only Chromium reports how many elements a style pass recomputed');
  await page.goto('/docs/editor/email-editor');
  await waitForHydration(page);
  const editor = page.getByRole('textbox', { name: 'Email body' }).first();
  await editor.getByText('plan is ready.').click();
  await page.keyboard.press('End');
  const paragraphs = editor.getByRole('paragraph');
  const before = await paragraphs.count();

  const restyled = await mostRestyled(browser, page, async () => {
    await page.keyboard.press('Enter');
    await page.keyboard.type('One more line');
    await expect(editor.getByText('One more line')).toBeVisible();
    await expect(paragraphs).toHaveCount(before + 1);
  });

  expect(restyled).toBeLessThan((await page.locator('*').count()) / 2);
});
