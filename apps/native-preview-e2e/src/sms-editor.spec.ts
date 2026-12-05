import { expect, test } from '@playwright/test';

import { DRAWN, NOT_FIREFOX, openDemo } from './test/preview';

test('typing past one segment updates the native counter', async ({ page }) => {
  await openDemo(page, 'sms-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Message' });
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await expect(page.getByText('0 / 160 GSM-7', { exact: true })).toBeVisible();

  await page.keyboard.insertText('a'.repeat(160));
  await expect(page.getByText('160 / 160 GSM-7', { exact: true })).toBeVisible();
  await expect(page.getByText('The message is longer than allowed')).toBeHidden();
  await page.keyboard.type('b');

  await expect(page.getByText('161 / 160 GSM-7', { exact: true })).toBeVisible();
  await expect(page.getByText('The message is longer than allowed')).toBeVisible();
});

test('typing fast while the host echoes value keeps every character', { tag: NOT_FIREFOX }, async ({ page }) => {
  await openDemo(page, 'sms-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Message' });
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  const typed = 'The quick brown fox jumps over the lazy dog 0123456789. '.repeat(4).slice(0, 200);

  await textbox.pressSequentially(typed);

  await expect(textbox).toHaveText(typed);
  await expect(page.getByText(`${typed.length} / 160 GSM-7`, { exact: true })).toBeVisible();
});
