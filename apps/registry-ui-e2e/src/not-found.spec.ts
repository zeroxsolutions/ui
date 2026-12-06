import { expect, test } from './test/fixtures';

test('a page the web docs lack answers 404 with its section index', async ({ page }) => {
  let response = await page.goto('/docs/components/base/no-such-component');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Components' }).getByRole('link', { name: 'Status Indicator', exact: true }),
  ).toHaveAttribute('href', '/docs/components/base/status-indicator');

  response = await page.goto('/docs/nope');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Docs' }).getByRole('link', { name: 'Installation', exact: true }),
  ).toHaveAttribute('href', '/docs/installation');

  response = await page.goto('/nope');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to the docs' })).toHaveAttribute('href', '/docs');
});

test('the native docs paths answer 404, with no redirect', async ({ request }) => {
  for (const path of ['/native', '/docs/native', '/native/components/nativewind/button']) {
    const response = await request.get(path, { maxRedirects: 0 });

    expect(response.status(), path).toBe(404);
  }
});
