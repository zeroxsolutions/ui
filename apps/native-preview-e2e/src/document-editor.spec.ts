import { expect, test } from '@playwright/test';

import { DRAWN, openDemo } from './test/preview';

/** A phone's window, where the editor's panels open as sheets. */
const PHONE = { width: 375, height: 812 };

/** What a spec reads of an element's page, which this project types without the DOM's own library. */
interface InPage {
  ownerDocument: {
    defaultView: {
      requestAnimationFrame(next: () => void): number;
      getSelection(): { toString(): string } | null;
    };
  };
}

test("typing in the content reaches the host's onChange", async ({ page }) => {
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);

  await textbox.click();
  await page.keyboard.type('one two three');

  await expect(page.getByText('3 words')).toBeVisible();
});

test('Bold on the native toolbar bolds the selected word', async ({ page }) => {
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.click();
  await page.keyboard.type('one');
  // The host counts the words from a snapshot sent after the one that docked the toolbar on taking the focus.
  await expect(page.getByText('1 word', { exact: true })).toBeVisible();
  await page.keyboard.press('Shift+Home');
  await expect
    .poll(() => textbox.evaluate((box: InPage) => box.ownerDocument.defaultView.getSelection()?.toString()))
    .toBe('one');
  // Hovering waits for Bold to stand still, then leaves the pointer over it. A person holds a press for several
  // frames, long enough for the content's snapshot of a blur to reach the host.
  await page.getByRole('button', { name: 'Bold' }).hover();
  await page.mouse.down();
  await textbox.evaluate(
    (box: InPage) =>
      new Promise<void>((resolve) => {
        const view = box.ownerDocument.defaultView;
        let frames = 3;
        const next = (): void => void (--frames === 0 ? resolve() : view.requestAnimationFrame(next));
        view.requestAnimationFrame(next);
      }),
  );
  await page.mouse.up();

  await expect(textbox.locator('strong')).toHaveText('one');
  await expect(textbox).toBeFocused();
});

test('a menu in the content is drawn in the style', async ({ page }) => {
  await openDemo(page, 'document-editor-table-demo');
  // The document's own, before the code block's pane.
  const textbox = page.getByRole('textbox').first();
  await expect(textbox).toBeVisible(DRAWN);

  // The code block's settings are its pane's own, so the content draws their menu itself.
  await page.getByRole('button', { name: 'Code settings' }).click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();

  // The content's sheet reaches only what its root holds, so the menu has to mount under the element that holds
  // the document and none of what the host draws, such as the demo's caption.
  const caption = page.getByText('Quarterly figures', { exact: true });
  await expect(caption).toBeVisible();
  const holdsMenuNotCaption = await textbox.evaluate(
    (box, [drawn, hosted]) => {
      let ancestor = box.parentElement;
      while (ancestor !== null && !ancestor.contains(drawn)) ancestor = ancestor.parentElement;
      return ancestor !== null && !ancestor.contains(hosted);
    },
    [await menu.elementHandle(), await caption.elementHandle()] as const,
  );
  expect(holdsMenuNotCaption).toBe(true);
});

test('typing goes on while the slash menu is open', async ({ page }) => {
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.click();

  await page.keyboard.type('/');
  const quote = page.getByRole('button', { name: 'Quote' });
  await expect(quote).toBeVisible();
  await expect(page.getByRole('button', { name: 'Heading 1', exact: true })).toBeVisible();
  await page.keyboard.type('quo');

  await expect(textbox).toHaveText('/quo');
  await expect(textbox).toBeFocused();
  await expect(page.getByRole('button', { name: 'Heading 1', exact: true })).toBeHidden();
  await quote.click();

  await expect(textbox.locator('blockquote')).toBeVisible();
  await expect(textbox).toHaveText('');
  await expect(textbox).toBeFocused();
  await expect(quote).toBeHidden();
});

test("a preset tapped on a phone lands after the caret's top-level block", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.click();
  await page.keyboard.type('one');
  await page.keyboard.press('Enter');
  await page.keyboard.type('two');
  await textbox.getByText('one', { exact: true }).click();

  await page.getByRole('button', { name: 'Presets' }).click();
  const panel = page.getByRole('dialog', { name: 'Presets' });
  // The sheet's own element is laid out by its motion; its title is what the author sees.
  await expect(panel.getByRole('heading', { name: 'Presets' })).toBeVisible();
  await panel.getByRole('button', { name: 'Callout with a button' }).click();

  await expect(panel).toHaveCount(0);
  await expect(textbox.getByText('Write a sentence or two here.')).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  const saved = JSON.parse((await page.getByRole('region', { name: 'Saved document' }).textContent()) || 'null') as {
    content: { type: string }[];
  } | null;
  expect(saved?.content.map(({ type }) => type)).toEqual(['paragraph', 'callout', 'paragraph']);
});
