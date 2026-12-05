import { expect, test, type Locator, type Page } from '@playwright/test';

import { CHROMIUM_ONLY, DRAWN, boxOf, openDemo } from './test/preview';

/** A phone's window, where the editor's panels open as sheets. */
const PHONE = { width: 375, height: 812 };

/** A phone's window shorter than the demo, so its page scrolls. */
const SHORT_PHONE = { width: 375, height: 300 };

/** What a spec reads of an element's page, which this project types without the DOM's own library. */
interface InPage {
  ownerDocument: {
    defaultView: {
      requestAnimationFrame(next: () => void): number;
      getSelection(): { toString(): string } | null;
    };
  };
}

/** An element of the page as a spec reads its computed style, which this project types without the DOM's library. */
interface Styled {
  parentElement: Styled | null;
  ownerDocument: {
    defaultView: { getComputedStyle(element: Styled): { fontWeight: string; listStyleType: string } };
  };
}

/** Opens the demo's document and empties it, so a spec types into a document of its own, not the demo's text. */
async function openEmptied(page: Page): Promise<Locator> {
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Trip notes' });
  await expect(textbox).toBeVisible(DRAWN);
  // The web demo's document, which the host opens with.
  await expect(textbox.getByRole('heading', { name: 'Weekend in Hoi An' })).toBeVisible();
  await textbox.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await expect(textbox).toHaveText('');
  return textbox;
}

// On the web export the content shares the page with the app's own sheet, whose reset would strip its typography.
test("the content keeps its heading's weight and its list's bullets beside the app's own sheet", async ({ page }) => {
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Trip notes' });
  const heading = textbox.getByRole('heading', { name: 'Weekend in Hoi An' });
  await expect(heading).toBeVisible(DRAWN);

  const weight = await heading.evaluate(
    (element: Styled) => element.ownerDocument.defaultView.getComputedStyle(element).fontWeight,
  );
  const bullets = await textbox
    .getByRole('listitem')
    .filter({ hasText: 'The old town by lantern light' })
    .evaluate(
      (element: Styled) => element.ownerDocument.defaultView.getComputedStyle(element.parentElement!).listStyleType,
    );

  expect(Number(weight)).toBeGreaterThanOrEqual(600);
  expect(bullets).toBe('disc');
});

test('the host counts the words of the document the editor opens with', async ({ page }) => {
  await openDemo(page, 'document-editor-demo');
  await expect(page.getByRole('textbox', { name: 'Trip notes' })).toBeVisible(DRAWN);

  await expect(page.getByText(/^\d+ words?$/)).not.toHaveText('0 words');
});

test("a toolbar key's panel hangs from the key on a tablet, where the toolbar stands once it is open", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Trip notes' });
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.getByRole('heading', { name: 'Weekend in Hoi An' }).click();

  await page.getByRole('group', { name: 'Formatting' }).getByRole('button', { name: 'Block type' }).click();

  const panel = page.getByRole('dialog', { name: 'Block type' });
  await expect(panel).toBeInViewport();
  // The toolbar leaves the keyboard's dock as the panel takes the focus, and the panel moves after its key; the
  // popover starts at the key's edge, and moves up or down only as far as the window needs.
  const key = page.getByRole('group', { name: 'Formatting' }).getByRole('button', { name: 'Block type' });
  await expect
    .poll(async () => {
      const [at, from] = await Promise.all([panel.boundingBox(), key.boundingBox()]);
      return at === null || from === null ? null : Math.abs(at.x - from.x);
    })
    .toBeLessThan(24);
  // Below the key there is no room for the whole panel, nor above it: it stays inside the window and scrolls.
  await expect(panel).toBeInViewport({ ratio: 1 });
});

test("typing in the content reaches the host's onChange", async ({ page }) => {
  const textbox = await openEmptied(page);

  await textbox.click();
  await page.keyboard.type('one two three');

  await expect(page.getByText('3 words')).toBeVisible();
});

test('Bold on the native toolbar bolds the selected word', async ({ page }) => {
  const textbox = await openEmptied(page);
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
  const textbox = await openEmptied(page);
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
  const textbox = await openEmptied(page);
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

test("a tap on a block's grip opens the block menu on a phone", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await openDemo(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);
  await textbox.getByRole('heading', { name: 'Weekend in Hoi An' }).click();

  // The grip is drawn beside the contenteditable, not inside it, as the visual suite's block menu capture finds it.
  await page.getByRole('button', { name: 'Block handle' }).click();

  const panel = page.getByRole('dialog', { name: 'Block actions' });
  await expect(panel.getByRole('heading', { name: 'Block actions' })).toBeVisible();
});

test('the viewer shows the document the editor saved, read only', async ({ page }) => {
  const textbox = await openEmptied(page);
  await textbox.click();
  await page.keyboard.type('Saved and shown');
  await expect(page.getByText('3 words')).toBeVisible();

  await page.getByRole('button', { name: 'Save' }).click();

  const viewer = page.getByRole('region', { name: 'Document viewer' });
  await expect(viewer.getByText('Saved and shown')).toBeVisible(DRAWN);
  await expect(viewer.getByRole('textbox')).toHaveCount(0);
});

/** The address the viewer's link cases open, which no outside server answers. */
const GUIDE = 'https://example.com/guide';

test('a link tapped in the viewer opens on the device, and the page stays', async ({ page, context }) => {
  // The page a device would open, answered here so the run reaches no outside server.
  await context.route('https://example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'Guide' }));
  await page.setViewportSize(PHONE);
  const textbox = await openEmptied(page);
  await textbox.click();
  // The content links an address as it is typed.
  await page.keyboard.type(`${GUIDE} `);
  await expect(textbox.getByRole('link', { name: GUIDE })).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  const viewer = page.getByRole('region', { name: 'Document viewer' });
  await expect(viewer.getByRole('link', { name: GUIDE })).toBeVisible(DRAWN);
  const editorPage = page.url();

  // React Native Web's `Linking.openURL` opens the address in a new window.
  const opened = context.waitForEvent('page');
  await viewer.getByRole('link', { name: GUIDE }).click();

  await expect.poll(async () => (await opened).url()).toBe(GUIDE);
  expect(page.url()).toBe(editorPage);
});

/** A picture of one pixel, which the library picker's file chooser is answered with. */
const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

test('an image inserted from the slash menu takes a photo from the library through its Upload', async ({ page }) => {
  await page.setViewportSize(PHONE);
  const textbox = await openEmptied(page);
  await textbox.click();
  await page.keyboard.type('/image');
  await page.getByRole('button', { name: 'Image', exact: true }).click();

  await textbox.getByRole('button', { name: 'Edit' }).click();
  const address = page.getByRole('dialog', { name: 'Link' });
  await address.getByRole('button', { name: 'Upload' }).click();
  const panel = page.getByRole('dialog', { name: 'Upload' });
  await expect(panel.getByRole('heading', { name: 'Upload' })).toBeVisible();
  // On the web the picker opens the browser's file chooser, which a person answers with a file from the disk.
  const chooser = page.waitForEvent('filechooser');
  await panel.getByRole('button', { name: 'Choose a photo' }).click();
  await (await chooser).setFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: ONE_PIXEL_PNG });

  await expect(panel).toHaveCount(0);
  await expect(textbox.getByRole('progressbar')).toBeVisible();
  await expect(textbox.getByRole('progressbar')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save' }).click();
  const saved = JSON.parse((await page.getByRole('region', { name: 'Saved document' }).textContent()) || 'null') as {
    content: { type: string; attrs?: { src?: string } }[];
  } | null;
  expect(saved?.content.find(({ type }) => type === 'image')?.attrs).toMatchObject({
    src: 'https://ui.zeroxsolutions.com/og/docs/editor/document-editor/image.png',
  });
});

/** One finger on the page, through Chromium's touch input; its moves and its lift reach the touch it started. */
interface Finger {
  down(x: number, y: number): Promise<void>;
  /** Moves the finger to `x, y` in small moves, as a hand travels. */
  slide(x: number, y: number): Promise<void>;
  up(): Promise<void>;
}

/** A finger on `page`. Chromium keeps a touch per session, so every touch of one gesture goes through one session. */
async function fingerOn(page: Page): Promise<Finger> {
  const cdp = await page.context().newCDPSession(page);
  let at = { x: 0, y: 0 };
  return {
    down: async (x, y) => {
      at = { x, y };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    },
    slide: async (x, y) => {
      const from = at;
      for (let step = 1; step <= 8; step += 1) {
        at = { x: from.x + ((x - from.x) * step) / 8, y: from.y + ((y - from.y) * step) / 8 };
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at] });
      }
    },
    up: async () => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
  };
}

test.describe('with a finger', () => {
  test.use({ hasTouch: true, testIdAttribute: 'data-slot' });

  test('a long-press on the grip moves the block', { tag: CHROMIUM_ONLY }, async ({ page }) => {
    await page.setViewportSize(PHONE);
    const textbox = await openEmptied(page);
    await page.keyboard.type('one');
    await page.keyboard.press('Enter');
    await page.keyboard.type('two');
    await page.keyboard.press('Enter');
    await page.keyboard.type('three');
    const one = await boxOf(textbox.getByText('one', { exact: true }));
    await page.touchscreen.tap(one.x + one.width / 2, one.y + one.height / 2);
    const grip = page.getByRole('button', { name: 'Block handle' });
    await expect(grip).toBeVisible();
    const box = await boxOf(grip);
    const finger = await fingerOn(page);

    await finger.down(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByTestId('document-editor-content')).toHaveAttribute('data-dragging');
    const two = await boxOf(textbox.getByText('two', { exact: true }));
    await finger.slide(box.x + box.width / 2, two.y + two.height - 2);
    await finger.up();

    await expect(textbox.getByRole('paragraph')).toHaveText(['two', 'one', 'three']);
  });

  test('a vertical swipe on the content still scrolls', { tag: CHROMIUM_ONLY }, async ({ page }) => {
    await page.setViewportSize(SHORT_PHONE);
    await openDemo(page, 'document-editor-demo');
    const textbox = page.getByRole('textbox');
    await expect(textbox).toBeVisible(DRAWN);
    const heading = textbox.getByRole('heading', { name: 'Weekend in Hoi An' });
    const before = await boxOf(heading);
    const box = await boxOf(textbox);
    const x = box.x + box.width / 2;
    const from = Math.min(box.y + box.height, SHORT_PHONE.height) - 20;
    const finger = await fingerOn(page);

    await finger.down(x, from);
    await finger.slide(x, from - 200);
    await finger.up();

    await expect.poll(async () => (await boxOf(heading)).y).toBeLessThan(before.y - 50);
  });
});
