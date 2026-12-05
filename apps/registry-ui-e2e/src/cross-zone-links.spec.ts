import { expect, test } from './test/fixtures';

test('/docs/native answers 404', async ({ request }) => {
  const response = await request.get('/docs/native', { maxRedirects: 0 });

  expect(response.status()).toBe(404);
});
