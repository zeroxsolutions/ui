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

test('a tooltip in the content is drawn in the style', async ({ page }) => {
  await openDemo(page, 'document-editor-table-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);

  await page.getByText('C1', { exact: true }).click();
  await page.getByRole('button', { name: 'Full width' }).hover();
  const tooltip = page.getByText('Full width', { exact: true });
  await expect(tooltip).toBeVisible();

  // The content's sheet reaches only what its root holds, so the tooltip has to mount under the element that holds
  // the document and none of what the host draws, such as the demo's caption.
  const caption = page.getByText('Quarterly figures', { exact: true });
  await expect(caption).toBeVisible();
  const holdsTooltipNotCaption = await textbox.evaluate(
    (box, [drawn, hosted]) => {
      let ancestor = box.parentElement;
      while (ancestor !== null && !ancestor.contains(drawn)) ancestor = ancestor.parentElement;
      return ancestor !== null && !ancestor.contains(hosted);
    },
    [await tooltip.elementHandle(), await caption.elementHandle()] as const,
  );
  expect(holdsTooltipNotCaption).toBe(true);
});
