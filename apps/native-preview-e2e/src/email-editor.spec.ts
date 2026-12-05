import { expect, test, type Page } from '@playwright/test';

import { DRAWN, openDemo } from './test/preview';

/** A phone's window, where the editor's panels open as sheets and the preview sits behind a tab. */
const PHONE = { width: 375, height: 812 };

/** A picture of one pixel, which the library picker's file chooser is answered with. */
const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

/** The address of a picture of the parcel, which the hero's image is set to. */
const PARCEL = 'https://ui.zeroxsolutions.com/og/docs/editor/email-editor/image.png';

/** Opens the email editor's demo on a phone, and answers its content once it is drawn. */
async function openEmailEditor(page: Page, label = 'Email body') {
  await page.setViewportSize(PHONE);
  await openDemo(page, 'email-editor-demo');
  const textbox = page.getByRole('textbox', { name: label });
  await expect(textbox).toBeVisible(DRAWN);
  return textbox;
}

test("the email content is a textbox named by the host's label", async ({ page }) => {
  await openDemo(page, 'email-editor-demo');

  await expect(page.getByRole('textbox', { name: 'Email body' })).toBeVisible(DRAWN);
});

test("the callout's emoji artwork loads", async ({ page }) => {
  const artwork = page.waitForResponse((response) => response.url().endsWith('/flat/2139-fe0f.svg'), DRAWN);

  await openDemo(page, 'email-editor-demo');

  expect((await artwork).status()).toBe(200);
});

test('the preview frame shows the rendered email', async ({ page }) => {
  await openEmailEditor(page);

  await page.getByRole('tab', { name: 'Preview' }).click();

  const frame = page.getByTitle('Email preview').contentFrame();
  await expect(frame.getByText('Welcome to ZUI, Lan')).toBeVisible(DRAWN);
});

test('editing an address field opens a native sheet', async ({ page }) => {
  const textbox = await openEmailEditor(page);

  await textbox.getByRole('button', { name: 'Image' }).first().click();

  const sheet = page.getByRole('dialog', { name: 'Link' });
  const field = sheet.getByRole('textbox', { name: 'Link' });
  await expect(field).toBeVisible();
  await field.fill(PARCEL);
  await sheet.getByRole('button', { name: 'Apply' }).click();
  await expect(sheet).toHaveCount(0);

  // The sheet opens again on the address the block now holds.
  await textbox.getByRole('button', { name: 'Image' }).first().click();
  await expect(field).toHaveValue(PARCEL);
});

test("a French host sees French in the toolbar, the sheets, the email's problems and an upload", async ({ page }) => {
  await openEmailEditor(page);
  await page.getByRole('radio', { name: 'Français' }).click();
  const textbox = page.getByRole('textbox', { name: "Corps de l'e-mail" });
  await expect(textbox).toBeVisible(DRAWN);

  await expect(page.getByRole('group', { name: 'Mise en forme' }).getByRole('button', { name: 'Gras' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Aperçu' })).toBeVisible();
  await expect(page.getByText("Une variable obligatoire n'est pas utilisée : {{promo_code}}")).toBeVisible();
  await textbox.getByRole('button', { name: 'Image' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Lien' });
  await expect(sheet.getByRole('button', { name: 'Appliquer' })).toBeVisible();
  // The content checks the address and words its refusal in the host's words.
  await sheet.getByRole('textbox', { name: 'Lien' }).fill('http://cdn.example.test/colis.png');
  await expect(sheet.getByText("L'image doit se charger en https:// ou par une variable de lien")).toBeVisible();
  await sheet.getByRole('button', { name: 'Téléverser' }).click();
  const upload = page.getByRole('dialog', { name: 'Téléverser' });
  const chooser = page.waitForEvent('filechooser');
  await upload.getByRole('button', { name: 'Choisir une photo' }).click();
  await (await chooser).setFiles({ name: 'colis.png', mimeType: 'image/png', buffer: ONE_PIXEL_PNG });

  await expect(textbox.getByText('Envoi de colis.png')).toBeVisible();
});

test("refused inputs answer with the email's own messages", async ({ page }) => {
  const textbox = await openEmailEditor(page);
  await expect(page.getByText('A required variable is not used: {{promo_code}}')).toBeVisible();

  await textbox.getByRole('button', { name: 'Image' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Link' });
  await sheet.getByRole('textbox', { name: 'Link' }).fill('http://cdn.example.test/parcel.png');
  await expect(sheet.getByText('The image must load from https:// or a link variable')).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Apply' })).toBeDisabled();

  await sheet.getByRole('button', { name: 'Upload' }).click();
  const upload = page.getByRole('dialog', { name: 'Upload' });
  const chooser = page.waitForEvent('filechooser');
  await upload.getByRole('button', { name: 'Choose a photo' }).click();
  await (await chooser).setFiles({ name: 'huge.png', mimeType: 'image/png', buffer: Buffer.alloc(2_000_000) });
  await expect(page.getByText(/^The file is larger than/)).toBeVisible();
});

test("a link tapped in a read-only email opens on the device, and the editor's page stays", async ({
  page,
  context,
}) => {
  // The page a device would open, answered here so the run reaches no outside server.
  await context.route('https://example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'Guide' }));
  await openDemo(page, 'email-editor-read-only-demo');
  const textbox = page.getByRole('textbox', { name: 'Sent email' });
  await expect(textbox).toBeVisible(DRAWN);
  const editorPage = page.url();

  // React Native Web's `Linking.openURL` opens the address in a new window.
  const opened = context.waitForEvent('page');
  await textbox.getByRole('link', { name: 'getting started guide' }).click();

  await expect.poll(async () => (await opened).url()).toBe('https://example.com/guide');
  expect(page.url()).toBe(editorPage);
  await expect(textbox).toBeVisible();
});
