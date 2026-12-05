import { readFileSync } from 'node:fs';

import { type Locator, type Page, expect, test } from '@playwright/test';

import { DRAWN, type DemoLook, boxOf, openDemo } from '../test/preview';

/** The instant the page's clock reads throughout a run, as in `packages/ui`'s visual suite. */
const VISUAL_CLOCK = '2026-01-15T09:30:00Z';

/** A phone's window, where the editors' panels open as sheets. */
const PHONE = { width: 375, height: 812 };

/** A tablet's window in landscape, where the panels hang from their block and the side panels sit beside. */
const TABLET = { width: 1024, height: 768 };

/** The tag `playwright.visual.config.mts` captures in every engine and style. */
const EVERY_LOOK = '@every-look';

/** A picture of one pixel, which the library picker's file chooser is answered with. */
const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

/** The running project's style and scheme, which its metadata carries. */
function lookOfProject(): DemoLook {
  const { style, theme } = test.info().project.metadata as { style: string; theme: 'light' | 'dark' };
  return { style, theme };
}

/** Opens `demo` in the project's style and scheme with the page's date fixed. */
async function openScreen(page: Page, demo: string): Promise<void> {
  await page.clock.setFixedTime(VISUAL_CLOCK);
  await openDemo(page, demo, lookOfProject());
}

/** Opens the document editor's demo, and answers its content once the demo's document is drawn. */
async function openDocument(page: Page): Promise<Locator> {
  await openScreen(page, 'document-editor-demo');
  const textbox = page.getByRole('textbox');
  await expect(textbox).toBeVisible(DRAWN);
  await expect(textbox.getByRole('heading', { name: 'Weekend in Hoi An' })).toBeVisible();
  return textbox;
}

/**
 * Waits for the formatting toolbar to stand on the keyboard's dock, across the window's bottom, or off it. The root
 * moves it there once the content's snapshot says the content holds the focus, a frame or more after the click that
 * gave the focus, and the dock and the place under the content are two toolbars: a key pressed as one replaces the
 * other is lost, and a panel opened from the one under the content reads a snapshot from before the caret was placed.
 */
async function expectToolbarDocked(page: Page, docked: boolean): Promise<void> {
  const window = page.viewportSize();
  if (window === null) throw new Error('The page has no viewport');
  await expect
    .poll(async () => {
      // A sheet is modal, and hides the toolbar under it from assistive technology. Both toolbars are drawn for a
      // moment as the root moves it.
      const toolbars = page.getByRole('group', { name: 'Formatting', includeHidden: true });
      if ((await toolbars.count()) !== 1) return null;
      const box = await toolbars.boundingBox();
      return box !== null && Math.round(box.y + box.height) === window.height;
    })
    .toBe(docked);
}

/** Opens the document editor's demo with the caret in its heading, where every toolbar key acts. */
async function openDocumentAtHeading(page: Page): Promise<Locator> {
  const textbox = await openDocument(page);
  await textbox.getByRole('heading', { name: 'Weekend in Hoi An' }).click();
  await expectToolbarDocked(page, true);
  return textbox;
}

/** Opens the email editor's demo, and answers its content once its problems are listed. */
async function openEmail(page: Page): Promise<Locator> {
  await openScreen(page, 'email-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Email body' });
  await expect(textbox).toBeVisible(DRAWN);
  await expect(page.getByText('A required variable is not used: {{promo_code}}')).toBeVisible();
  return textbox;
}

/**
 * Waits for the email editor to be laid out in `window`. On a tablet the editor fills the row until the renderer has
 * drawn the email, which then takes the column beside it, some time after the problems are listed.
 */
async function expectEmailLaidOut(page: Page, window: { width: number }): Promise<void> {
  if (window.width !== TABLET.width) return;
  await expect(page.getByTitle('Email preview').contentFrame().getByText('Welcome to ZUI, Lan')).toBeVisible(DRAWN);
}

/** Opens the SMS editor's demo, and answers its content once it is drawn. */
async function openSms(page: Page): Promise<Locator> {
  await openScreen(page, 'sms-editor-demo');
  const textbox = page.getByRole('textbox', { name: 'Message' });
  await expect(textbox).toBeVisible(DRAWN);
  return textbox;
}

/** The editor's formatting toolbar, which the root docks while the content holds the focus. */
const toolbarOf = (page: Page): Locator => page.getByRole('group', { name: 'Formatting' });

/**
 * Waits for the panel titled `title` to be drawn in the window: a sheet's own element is laid out by its motion, its
 * title is not, and a popover's title counts as visible wherever it hangs, the window's bottom past included.
 */
async function expectPanel(page: Page, title: string): Promise<void> {
  const heading = page.getByRole('dialog', { name: title }).getByRole('heading', { name: title });
  await expect(heading).toBeVisible();
  await expect(heading).toBeInViewport();
}

/**
 * Presses the toolbar's key `key` and waits for its panel titled `title` to settle: `shows` of the panel drawn in the
 * window, which a lazy panel draws after its title and a popover's list after its header, and the toolbar off the
 * keyboard's dock, as the panel takes the focus. On a tablet the popover then hangs from the key where it stands.
 */
async function openToolbarPanel(
  page: Page,
  key: { name: string; exact?: boolean },
  title: string,
  shows: (panel: Locator) => Locator,
): Promise<void> {
  await toolbarOf(page).getByRole('button', key).click();
  await expectPanel(page, title);
  const panel = page.getByRole('dialog', { name: title });
  await expect(shows(panel)).toBeInViewport();
  await expectToolbarDocked(page, false);
  if (page.viewportSize()?.width !== TABLET.width) return;
  const pressed = toolbarOf(page).getByRole('button', key);
  await expect
    .poll(async () => {
      const [at, from] = await Promise.all([panel.boundingBox(), pressed.boundingBox()]);
      return at === null || from === null ? null : Math.abs(at.x - from.x);
    })
    .toBeLessThan(24);
}

test.beforeEach(async ({ context, baseURL }) => {
  const testServer = new URL(String(baseURL)).host;
  const { standInImage, standInFont } = test.info().project.metadata as { standInImage: string; standInFont: string };
  const image = readFileSync(standInImage);
  const font = readFileSync(standInFont);
  await context.route(
    (url) => url.protocol.startsWith('http') && url.host !== testServer,
    (route) => {
      const type = route.request().resourceType();
      if (type === 'image') return route.fulfill({ contentType: 'image/svg+xml', body: image });
      if (type === 'font') return route.fulfill({ contentType: 'font/woff2', body: font });
      return route.fulfill({ status: 404, body: '' });
    },
  );
});

for (const window of [PHONE, TABLET]) {
  test.describe(`at ${window.width} wide`, { tag: EVERY_LOOK }, () => {
    test.use({ viewport: window });

    test('the document editor at rest', async ({ page }) => {
      await openDocument(page);

      await expect(page).toHaveScreenshot(`document-editor-${window.width}.png`);
    });

    test('the email editor at rest', async ({ page }) => {
      await openEmail(page);
      await expectEmailLaidOut(page, window);

      await expect(page).toHaveScreenshot(`email-editor-${window.width}.png`);
    });

    test('the SMS editor at rest', async ({ page }) => {
      await openSms(page);

      await expect(page).toHaveScreenshot(`sms-editor-${window.width}.png`);
    });

    test('the block type panel open', async ({ page }) => {
      await openDocumentAtHeading(page);

      await openToolbarPanel(page, { name: 'Block type' }, 'Block type', (panel) =>
        panel.getByRole('radio', { name: 'Text', exact: true }),
      );

      await expect(page).toHaveScreenshot(`block-type-panel-${window.width}.png`);
    });
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: PHONE });

  test('the slash menu open', async ({ page }) => {
    const textbox = await openDocument(page);
    const heading = textbox.getByRole('heading', { name: 'Weekend in Hoi An' });
    // Past the end of the heading's last line, so the caret lands after its last word however its lines wrap.
    const { width, height } = await boxOf(heading);
    await heading.click({ position: { x: width - 1, y: height - 1 } });
    await expectToolbarDocked(page, true);

    await page.keyboard.press('Enter');
    await expect(heading).toHaveText('Weekend in Hoi An');
    await page.keyboard.type('/');
    await expect(page.getByRole('button', { name: 'Quote' })).toBeVisible();

    await expect(page).toHaveScreenshot('slash-menu.png');
  });

  test('the block menu open', async ({ page }) => {
    await openDocumentAtHeading(page);

    // The grip is drawn beside the contenteditable, not inside it; the hidden one is out of the accessibility tree.
    await page.getByRole('button', { name: 'Block handle' }).click();
    await expectPanel(page, 'Block actions');

    await expect(page).toHaveScreenshot('block-menu.png');
  });

  test('the text alignment panel open', async ({ page }) => {
    await openDocumentAtHeading(page);

    await openToolbarPanel(page, { name: 'Text alignment' }, 'Text alignment', (panel) =>
      panel.getByRole('radio', { name: 'Align left' }),
    );

    await expect(page).toHaveScreenshot('align-panel.png');
  });

  test('the text color panel open', async ({ page }) => {
    await openDocumentAtHeading(page);

    await openToolbarPanel(page, { name: 'Text color' }, 'Text color', (panel) =>
      panel.getByRole('radio', { name: 'Red' }).first(),
    );

    await expect(page).toHaveScreenshot('color-panel.png');
  });

  test('the link panel open', async ({ page }) => {
    await openDocumentAtHeading(page);

    await openToolbarPanel(page, { name: 'Link', exact: true }, 'Link', (panel) => panel.getByRole('textbox'));

    await expect(page).toHaveScreenshot('link-panel.png');
  });

  test('the presets panel open', async ({ page }) => {
    await openDocumentAtHeading(page);

    await openToolbarPanel(page, { name: 'Presets' }, 'Presets', (panel) =>
      panel.getByRole('button', { name: 'Two columns' }),
    );

    await expect(page).toHaveScreenshot('presets-panel.png');
  });

  test('the layout panel open', async ({ page }) => {
    await openScreen(page, 'document-editor-table-demo');
    // The document's own, before the code block's pane.
    const textbox = page.getByRole('textbox').first();
    await expect(textbox).toBeVisible(DRAWN);
    await textbox.getByText('C1', { exact: true }).click();
    await expectToolbarDocked(page, true);

    await openToolbarPanel(page, { name: 'Block settings' }, 'Block settings', (panel) =>
      panel.getByRole('button', { name: 'Full width' }),
    );

    await expect(page).toHaveScreenshot('layout-panel.png');
  });

  test("the address panel open on an email's image", async ({ page }) => {
    const textbox = await openEmail(page);

    await textbox.getByRole('button', { name: 'Image' }).first().click();
    await expectPanel(page, 'Link');

    await expect(page).toHaveScreenshot('address-panel.png');
  });

  test('the upload panel open', async ({ page }) => {
    const textbox = await openEmail(page);
    await textbox.getByRole('button', { name: 'Image' }).first().click();

    await page.getByRole('dialog', { name: 'Link' }).getByRole('button', { name: 'Upload' }).click();
    await expectPanel(page, 'Upload');

    await expect(page).toHaveScreenshot('upload-panel.png');
  });

  test('the variable menu open', async ({ page }) => {
    await openSms(page);

    await toolbarOf(page).getByRole('button', { name: 'Variable' }).click();
    await expect(page.getByRole('list', { name: 'Variable' })).toBeVisible();

    await expect(page).toHaveScreenshot('variable-menu.png');
  });

  test("the email's preview", async ({ page }) => {
    await openEmail(page);

    await page.getByRole('tab', { name: 'Preview' }).click();
    const frame = page.getByTitle('Email preview').contentFrame();
    await expect(frame.getByText('Welcome to ZUI, Lan')).toBeVisible(DRAWN);

    await expect(page).toHaveScreenshot('email-preview.png');
  });

  test('an upload in flight', async ({ page }) => {
    // The demo's upload fills its progress a step every 100ms, so the clock is held for the capture: running it to
    // 450ms fills four steps, and three frames more let the content draw the fourth without reaching the fifth.
    await page.clock.install({ time: VISUAL_CLOCK });
    await openDemo(page, 'document-editor-demo', lookOfProject());
    const textbox = page.getByRole('textbox');
    await expect(textbox).toBeVisible(DRAWN);
    await textbox.click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('/file');
    await page.getByRole('button', { name: 'File', exact: true }).click();
    await textbox.getByRole('button', { name: 'Choose a file' }).click();
    await expectPanel(page, 'Upload');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('dialog', { name: 'Upload' }).getByRole('button', { name: 'Choose a photo' }).click();
    await page.clock.pauseAt(Date.parse(VISUAL_CLOCK) + 3_600_000);

    await (await chooser).setFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: ONE_PIXEL_PNG });
    await page.clock.runFor(450);
    for (let frame = 0; frame < 3; frame += 1) await page.clock.runFor(16);
    await expect(textbox.getByRole('progressbar')).toBeVisible();

    await expect(page).toHaveScreenshot('upload-in-flight.png');
  });
});
