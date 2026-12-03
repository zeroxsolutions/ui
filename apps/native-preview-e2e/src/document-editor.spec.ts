import { expect, test } from '@playwright/test';

import { DRAWN, openDemo } from './test/preview';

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

test('Bold on the docked toolbar bolds the selected word, the content keeping the focus through a held press', async ({
  page,
}) => {
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.click();
  await page.keyboard.type('one two');
  // The host counts the words from a snapshot sent after the one that docked the toolbar on taking the focus.
  await expect(page.getByText('2 words')).toBeVisible();
  for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowLeft');
  for (let step = 0; step < 3; step++) await page.keyboard.press('Shift+ArrowLeft');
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
