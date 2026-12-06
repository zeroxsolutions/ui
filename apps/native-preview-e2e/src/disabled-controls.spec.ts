import { expect, test } from '@playwright/test';

import { DRAWN, openDemo } from './test/preview';

// A disabled control is drawn at half opacity under either engine, as the web's are. On the web export a pressable is
// a div, which a stylesheet's `:disabled` never matches.

test('a disabled button is dimmed', async ({ page }) => {
  await openDemo(page, 'button-demo');
  const button = page.getByRole('button', { name: 'Disabled' });
  await expect(button).toBeDisabled(DRAWN);

  await expect(button).toHaveCSS('opacity', '0.5');
});

test("the editor toolbar's disabled toggle and the block type panel's disabled choice are dimmed", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Trip notes' });
  await expect(textbox).toBeVisible(DRAWN);
  // A document just opened has nothing to undo.
  const undo = page.getByRole('group', { name: 'Formatting' }).getByRole('button', { name: 'Undo' });
  await expect(undo).toBeDisabled();
  await expect(undo).toHaveCSS('opacity', '0.5');

  await textbox.getByRole('heading', { name: 'Weekend in Hoi An' }).click();
  // The key is pressed once the toolbar stands on the keyboard's dock, where the root moves it as the content's
  // snapshot of the focus arrives; a press as one toolbar replaces the other is lost.
  await expect
    .poll(async () => {
      const box = await page.getByRole('group', { name: 'Formatting' }).boundingBox();
      return box === null ? null : Math.round(box.y + box.height);
    })
    .toBe(812);
  await page.getByRole('group', { name: 'Formatting' }).getByRole('button', { name: 'Block type' }).click();

  // A heading takes no paragraph size.
  const lead = page.getByRole('dialog', { name: 'Block type' }).getByRole('radio', { name: 'Lead' });
  await expect(lead).toBeDisabled();
  await expect(lead).toHaveCSS('opacity', '0.5');
});
