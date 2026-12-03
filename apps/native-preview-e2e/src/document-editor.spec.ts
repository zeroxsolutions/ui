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

  // The content's sheet reaches only what its root holds, so the tooltip has to mount under the root that holds the
  // document, below the page's body.
  const sharedAncestor = await textbox.evaluate(
    (box, drawn) => {
      let ancestor = box.parentElement;
      while (ancestor !== null && !ancestor.contains(drawn)) ancestor = ancestor.parentElement;
      return ancestor === null ? null : ancestor.tagName;
    },
    await tooltip.elementHandle(),
  );
  expect(sharedAncestor).not.toBeNull();
  expect(sharedAncestor).not.toMatch(/^(?:BODY|HTML)$/);
});
