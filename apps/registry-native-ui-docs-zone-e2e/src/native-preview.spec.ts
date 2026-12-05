import { expect, test } from './test/fixtures';
import { DRAWN, inside } from './test/native-preview';

const BUTTON = '/native/components/nativewind/button';
const UNIWIND_BUTTON = '/native/components/uniwind/button';

test.slow(true, 'a frame may take all of DRAWN to draw, outlasting the default');

test.use({ colorScheme: 'light' });

test("the theme page draws the theme's colours and its font weights", async ({ page }) => {
  await page.goto('/native/components/nativewind/theme');

  const theme = inside(page, 'Theme demo');
  await expect(theme.getByText('primary', { exact: true })).toBeVisible(DRAWN);
  await expect(theme.getByText('Bold 700', { exact: true })).toBeVisible();
});

test('a native component page draws its demo in a frame, under either engine', async ({ page }) => {
  for (const [path, demo, label] of [
    [BUTTON, 'Button demo', 'Continue'],
    ['/native/components/uniwind/card', 'Card demo', 'Pay'],
  ] as const) {
    await page.goto(path);

    await expect(inside(page, demo).getByRole('button', { name: label, exact: true }), path).toBeVisible(DRAWN);
  }
});

test('a demo in its frame opens a dialog, which Escape closes back onto its trigger', async ({ page }) => {
  await page.goto('/native/components/nativewind/dialog');
  const demo = inside(page, 'Dialog demo');
  const trigger = demo.getByRole('button', { name: 'Open Dialog', exact: true });
  const dialog = demo.getByRole('dialog', { name: 'Edit profile' });

  await trigger.click(DRAWN);
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("a native page offers no Native platform, as the store's Expo Go opens SDK 58 and the demos are on SDK 56", async ({
  page,
}) => {
  await page.goto(BUTTON);

  await expect(inside(page, 'Button demo').getByRole('button', { name: 'Continue', exact: true })).toBeVisible(DRAWN);
  await expect(page.getByRole('combobox', { name: 'Platform' })).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'QR code that opens this demo in Expo Go' })).toHaveCount(0);
});

test('a Uniwind page draws the Uniwind export', async ({ page }) => {
  // The frame asks for the export's index.html, which Cloudflare's assets answer with a redirect to its folder.
  const uniwindExport = page.waitForResponse(
    (response) =>
      response.request().resourceType() === 'document' &&
      new URL(response.url()).pathname.startsWith('/native-preview-uniwind/') &&
      response.ok(),
  );
  await page.goto(`${UNIWIND_BUTTON}?style=nova`);

  await uniwindExport;
  await expect(inside(page, 'Button demo').getByRole('button', { name: 'Continue', exact: true })).toBeVisible(DRAWN);
});

test("the frame shows the demo's source in its Code tab", async ({ page }) => {
  await page.goto(BUTTON);

  await page.getByRole('tab', { name: 'Code' }).click();

  await expect(page.getByText('function ButtonDemo(): ReactNode {')).toBeVisible();
});

test('a frame that cannot load says so instead of staying blank', async ({ page }) => {
  await page.route('**/native-preview/**', (route) => route.abort());
  await page.goto(BUTTON);

  // Firefox and WebKit fire no load event for an aborted frame, so there the frame reads as failed only
  // once the 15 seconds it is given to draw have passed.
  await expect(page.getByRole('alert').filter({ hasText: 'The preview did not load' })).toBeVisible({
    timeout: 20_000,
  });
});

test('a frame whose page is missing says so at once, not after the wait for a slow draw', async ({ page }) => {
  await page.route('**/native-preview/**', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'text/html',
      body: '<!doctype html><title>Not found</title>',
    }),
  );
  await page.goto(BUTTON);

  // Well under the 15 seconds a frame is given to draw before it reads as failed.
  await expect(page.getByRole('alert').filter({ hasText: 'The preview did not load' })).toBeVisible({
    timeout: 5_000,
  });
});
