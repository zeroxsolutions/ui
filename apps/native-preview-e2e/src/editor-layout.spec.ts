import { type Locator, type Page, expect, test } from '@playwright/test';

import { CHROMIUM_ONLY, DRAWN, boxOf, openDemo } from './test/preview';

/** A phone's window, where the editor's panels open as sheets. */
const PHONE = { width: 375, height: 812 };

/** How far a drag moves a width handle: enough to change the width by more than one step at a phone's width. */
const DRAG_PX = 40;

/** A block of the saved document, as the demo shows it. */
interface SavedNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: SavedNode[];
}

/** Opens the demo of an image and a table at a phone's width, once its content is drawn. */
async function openLayoutDemo(page: Page): Promise<Locator> {
  await page.setViewportSize(PHONE);
  await openDemo(page, 'document-editor-table-demo');
  // The document's own, before the code block's pane.
  const textbox = page.getByRole('textbox').first();
  await expect(textbox).toBeVisible(DRAWN);
  return textbox;
}

/**
 * Presses Save and reads the attributes of the first block of `type` in the document it shows. A Save pressed again
 * may still show the last save's document, so a spec reads it through `expect.poll`.
 */
async function savedAttrsOf(page: Page, type: string): Promise<Record<string, unknown>> {
  await page.getByRole('button', { name: 'Save' }).click();
  const doc = JSON.parse(
    (await page.getByRole('region', { name: 'Saved document' }).textContent()) || 'null',
  ) as SavedNode | null;
  return doc?.content?.find((node) => node.type === type)?.attrs ?? {};
}

/** The width of the image the demo saves. */
const savedImageWidth = async (page: Page): Promise<unknown> => (await savedAttrsOf(page, 'image')).width;

/** The handle on the image's leading edge, which a drag to the right narrows while the image sits at the start. */
const startHandleOf = (page: Page): Locator => page.getByRole('slider', { name: 'Resize from the left edge' });

/** Drags with one finger from `x, y` to `DRAG_PX` to the right, through Chromium's touch input. */
async function touchDrag(page: Page, x: number, y: number): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let step = 1; step <= 4; step += 1) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + (DRAG_PX * step) / 4, y }],
    });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test("dragging an image's width handle sets its width in one undo step", async ({ page }) => {
  await openLayoutDemo(page);
  await expect.poll(() => savedImageWidth(page)).toBe(0.5);
  const handle = await boxOf(startHandleOf(page));

  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2 + DRAG_PX, handle.y + handle.height / 2, { steps: 4 });
  await page.mouse.up();

  await expect.poll(() => savedImageWidth(page)).toBeLessThan(0.5);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => savedImageWidth(page)).toBe(0.5);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true });

  test('a touch drag of the width handle sets the width', { tag: CHROMIUM_ONLY }, async ({ page }) => {
    await openLayoutDemo(page);
    const handle = await boxOf(startHandleOf(page));

    await touchDrag(page, handle.x + handle.width / 2, handle.y + handle.height / 2);

    await expect.poll(() => savedImageWidth(page)).toBeLessThan(0.5);
  });

  test('a press 20pt off the visible width handle still resizes', { tag: CHROMIUM_ONLY }, async ({ page }) => {
    await openLayoutDemo(page);
    expect(await page.evaluate('matchMedia("(pointer: coarse)").matches')).toBe(true);
    const handle = await boxOf(startHandleOf(page));

    // A pointer press rather than a touch: Chromium moves a touch onto a target near it, which would hide a hit area
    // too narrow for the finger.
    const x = handle.x - 20;
    const y = handle.y + handle.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + DRAG_PX, y, { steps: 4 });
    await page.mouse.up();

    await expect.poll(() => savedImageWidth(page)).toBeLessThan(0.5);
  });

  test('a tap 30pt inside a cell from its border places the caret there', { tag: CHROMIUM_ONLY }, async ({ page }) => {
    await openLayoutDemo(page);
    expect(await page.evaluate('matchMedia("(pointer: coarse)").matches')).toBe(true);
    const slider = page.getByRole('slider', { name: 'Border after column 1' });
    // The table's columns are laid out again once the page settles, which moves the border by a few pixels: a tap
    // measured from where it first stood can land inside the grip's reach.
    let settledX: number | null = null;
    await expect
      .poll(
        async () => {
          const { x } = await boxOf(slider);
          const settled = x === settledX;
          settledX = x;
          return settled;
        },
        { intervals: [300] },
      )
      .toBe(true);
    const border = await boxOf(slider);

    // Level with the border's grip, whose hit area reaches farthest over the cell beside it.
    await page.touchscreen.tap(border.x + border.width / 2 - 30, border.y + border.height / 2);

    await expect
      .poll(() => page.evaluate('getSelection()?.anchorNode?.parentElement?.closest("td, th") != null'))
      .toBe(true);
    await expect(page.getByRole('button', { name: 'Block settings' })).toBeVisible();
    await expect.poll(async () => (await savedAttrsOf(page, 'table')).columnWidths).toBeNull();
  });
});

test('selecting a table shows Block settings, and pressing it opens the layout panel as a sheet', async ({ page }) => {
  const textbox = await openLayoutDemo(page);

  await textbox.getByText('C1', { exact: true }).click();

  // The caret goes into the cell and the keyboard stays: no panel opens by itself.
  const settings = page.getByRole('button', { name: 'Block settings' });
  await expect(settings).toBeVisible();
  await expect(textbox).toBeFocused();
  const panel = page.getByRole('dialog', { name: 'Block settings' });
  await expect(panel).toHaveCount(0);

  await settings.click();

  // The sheet's own element is laid out by its motion; its title is what the author sees.
  await expect(panel.getByRole('heading', { name: 'Block settings' })).toBeVisible();
  // A sheet is modal: what the screen draws behind it is out of reach until it closes.
  await expect(page.getByRole('button', { name: 'Save' })).toBeHidden();
  await panel.getByRole('button', { name: 'Full width' }).click();

  await expect(panel).toHaveCount(0);
  await expect.poll(async () => (await savedAttrsOf(page, 'table')).width).toBe('full');
});
