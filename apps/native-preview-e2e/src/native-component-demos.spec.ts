import { type Locator, expect, test } from '@playwright/test';

import { DRAWN, boxOf, openDemo } from './test/preview';

// These cases need events only a browser raises: a caller's `preventDefault` on a press, and keys other than
// return and backspace. The component specs' user-event raises neither, so each component's other cases are
// in packages/native-ui.

test.slow(true, 'an export may take all of DRAWN to draw, outlasting the default');

test('a chat suggestion whose caller prevents the default keeps its prompt, and another hands its prompt over', async ({
  page,
}) => {
  await openDemo(page, 'chat-suggestion-item-demo');

  await page.getByRole('button', { name: 'Summarise this document' }).click(DRAWN);
  await expect(page.getByText('Open a document to summarise it', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Suggest three ideas' }).click();
  await expect(page.getByText('Sent: "Suggest three ideas"', { exact: true })).toBeVisible();
});

test('a copy button copies, and copies nothing while its caller prevents the default', async ({ page }) => {
  // Reading the clipboard back needs a permission only Chromium grants, so the page keeps what it was handed.
  await page.addInitScript(`(() => {
    const writeText = Clipboard.prototype.writeText;
    window.handedToClipboard = [];
    Clipboard.prototype.writeText = function (text) {
      window.handedToClipboard.push(text);
      return writeText.call(this, text);
    };
  })()`);
  await openDemo(page, 'copy-button-demo');
  const handedToClipboard = (): Promise<string[]> => page.evaluate<string[]>('window.handedToClipboard');

  await page.getByRole('button', { name: 'Copy token', exact: true }).click(DRAWN);
  await expect(page.getByText('Show the token to copy it', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Copied', exact: true })).toBeVisible();
  await expect.poll(handedToClipboard).toEqual(['pnpm add @zeroxsolutions/icons']);

  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await page.getByRole('button', { name: 'Copy token', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Token copied', exact: true })).toBeVisible();
  await expect.poll(handedToClipboard).toEqual(['pnpm add @zeroxsolutions/icons', 'zx_live_4f9c2a7e']);
});

test('a number field steps on the arrows, and Escape drops the draft and keeps the last value', async ({ page }) => {
  await openDemo(page, 'number-field-demo');
  const width = page.getByRole('textbox', { name: 'Width', exact: true });

  await expect(width).toHaveValue('320', DRAWN);
  await width.click();
  await width.press('ArrowUp');
  await expect(width).toHaveValue('321');
  await width.press('ArrowDown');
  await width.press('ArrowDown');
  await expect(width).toHaveValue('319');

  await width.fill('500');
  await width.press('Escape');

  await expect(width).not.toBeFocused();
  await expect(width).toHaveValue('319');
});

test('a tag input keeps a tag whose remove its caller prevents', async ({ page }) => {
  await openDemo(page, 'tag-input-demo');

  await page.getByRole('button', { name: 'Remove design', exact: true }).click(DRAWN);
  await expect(page.getByText('Press its X again to remove design', { exact: true })).toBeVisible();
  await expect(page.getByText('design', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Confirm removing design', exact: true }).click();
  await expect(page.getByText('design', { exact: true })).toHaveCount(0);
});

test('a file tree moves focus on the arrows, Home and End, opens and closes a folder on Right and Left, selects on Enter and Space, keeps one row in the tab order, and lets Tab out', async ({
  page,
}) => {
  await openDemo(page, 'file-tree-demo');
  const tree = page.getByRole('tree', { name: 'Files', exact: true });
  const row = (name: string): Locator => tree.getByRole('treeitem', { name, exact: true });
  const src = row('src');
  const indexTs = row('index.ts');
  const readme = row('README.md');

  await expect(indexTs).toHaveAttribute('aria-selected', 'true', DRAWN);
  await tree.getByText('index.ts', { exact: true }).click();
  await expect(indexTs).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(row('util.ts')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(readme).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(row('util.ts')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(src).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(src).toBeFocused();
  await page.keyboard.press('End');
  await expect(readme).toBeFocused();

  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(indexTs).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(indexTs).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(src).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(src).toHaveAttribute('aria-expanded', 'false');
  await expect(indexTs).toHaveCount(0);
  await expect(src).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(src).toHaveAttribute('aria-expanded', 'true');
  await expect(src).toBeFocused();

  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(readme).toHaveAttribute('aria-selected', 'true');
  await expect(indexTs).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('Home');
  await page.keyboard.press('Space');
  await expect(src).toHaveAttribute('aria-selected', 'true');
  await expect(src).toHaveAttribute('aria-expanded', 'false');
  await expect(readme).toHaveAttribute('aria-selected', 'false');

  // The tree is the export's last control, so Firefox hands a Tab out of it to the browser and still reports the row
  // focused. Tabbing in from before the tree reaches the row last moved to instead, the one row in the tab order.
  await page.keyboard.press('End');
  await page.mouse.click(1, 1);
  await expect(readme).not.toBeFocused();
  await page.keyboard.press('Tab');
  await expect(readme).toBeFocused();
  await expect(src).not.toBeFocused();

  // A field after the tree gives a Tab out of it somewhere in the page to land, in Firefox too. A field, since WebKit
  // tabs past a button.
  await page.evaluate(
    "document.body.append(Object.assign(document.createElement('input'), { ariaLabel: 'After the tree' }))",
  );
  await page.keyboard.press('Home');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox', { name: 'After the tree', exact: true })).toBeFocused();
});

test('a tree row being renamed keeps its old name on Escape', async ({ page }) => {
  await openDemo(page, 'tree-item-demo');
  const field = page.getByRole('textbox', { name: 'New name for README.md', exact: true });

  await page.getByRole('button', { name: 'Rename README.md', exact: true }).click(DRAWN);
  await expect(field).toBeFocused();
  await field.fill('NOTES.md');
  await field.press('Escape');
  await expect(field).toHaveCount(0);
  await expect(page.getByText('README.md', { exact: true })).toBeVisible();
  await expect(page.getByText('NOTES.md', { exact: true })).toHaveCount(0);
});

test('a width handle resizes on a drag past 4px and not under it, by its step on the arrows, and toggles on Enter', async ({
  page,
}) => {
  await openDemo(page, 'width-handle-demo');
  const handle = page.getByRole('separator', { name: 'Resize panel', exact: true });

  await expect(page.getByText('Floating panel (160px)', { exact: true })).toBeVisible(DRAWN);
  const box = await boxOf(handle);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const step of [1, 2, 3]) await page.mouse.move(x + step, y);
  await page.mouse.up();
  // A drag reports nothing on the move that crosses 4px, so the width follows the 20px after it.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 5, y);
  await page.mouse.move(x + 25, y);
  await page.mouse.up();
  await expect(page.getByText('Floating panel (180px)', { exact: true })).toBeVisible();

  await handle.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByText('Floating panel (170px)', { exact: true })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Floating panel (190px)', { exact: true })).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(page.getByText('Panel', { exact: true })).toBeVisible();
});

test('a column menu item whose caller prevents the default keeps the column, and another hides its column', async ({
  page,
}) => {
  await openDemo(page, 'data-table-column-header-demo');
  const nameHeader = page.getByRole('button', { name: 'Name', exact: true });
  const sizeHeader = page.getByRole('button', { name: 'Size', exact: true });

  await nameHeader.click(DRAWN);
  await page.getByRole('menuitem', { name: 'Hide', exact: true }).click();
  await expect(page.getByText('Every file has a name, so this column stays', { exact: true })).toBeVisible();
  await expect(nameHeader).toBeVisible();

  await sizeHeader.click();
  await page.getByRole('menuitem', { name: 'Hide', exact: true }).click();
  await expect(sizeHeader).toHaveCount(0);
  await expect(nameHeader).toBeVisible();
});

const EDITORS = [
  { item: 'document-editor', label: 'Trip notes' },
  { item: 'email-editor', label: 'Email body' },
  { item: 'sms-editor', label: 'Message' },
] as const;

for (const { item, label } of EDITORS) {
  test(`the ${item} demo holds an editable content named by its label`, async ({ page }) => {
    await openDemo(page, `${item}-demo`);

    const content = page.getByRole('textbox', { name: label, exact: true });

    await expect(content).toBeVisible(DRAWN);
    await expect(content).toBeEditable();
  });
}

test("the theme demo draws the theme's colours and its font weights", async ({ page }) => {
  await openDemo(page, 'theme-demo');

  await expect(page.getByText('primary', { exact: true })).toBeVisible(DRAWN);
  await expect(page.getByText('Bold 700', { exact: true })).toBeVisible();
});

test('a demo opens a dialog, which Escape closes back onto its trigger', async ({ page }) => {
  await openDemo(page, 'dialog-demo');
  const trigger = page.getByRole('button', { name: 'Open Dialog', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Edit profile' });

  await trigger.click(DRAWN);
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
