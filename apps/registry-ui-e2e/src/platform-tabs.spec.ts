import { type Page } from '@playwright/test';

import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

/** A component page with a native twin: its Installation, Usage and API reference each hold a React and a React Native tab. */
const TWIN = '/docs/components/base/status-indicator';

const WEB_COMMAND = 'pnpm dlx shadcn@latest add @zui/status-indicator';

function platformTab(page: Page, name: 'React' | 'React Native') {
  return page.getByRole('tab', { name, exact: true });
}

/** The URL form of the React Native install, in the Installation's visible React Native tab. */
async function urlForm(page: Page) {
  // The engine panel a press leaves is still exposed for a moment after the press, beside the one it opens.
  const urlTab = page.getByRole('tab', { name: 'URL', exact: true });
  await expect(urlTab).toHaveCount(1);
  await urlTab.click();
  // Every panel stays in the page, so a lookup by text keeps to what the selected tabs show.
  return page.getByText(/^pnpm dlx shadcn@latest add https:\/\/\S+\/status-indicator\.json$/).filter({ visible: true });
}

async function chooseReactNative(page: Page): Promise<void> {
  await page.goto(TWIN);
  await waitForHydration(page);
  await platformTab(page, 'React Native').first().click();
  await expect(page).toHaveURL(/[?&]platform=react-native\b/);
}

test('React is selected and shows the web command', async ({ page }) => {
  await page.goto(TWIN);
  await waitForHydration(page);

  for (const tab of await platformTab(page, 'React').all()) await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(platformTab(page, 'React')).toHaveCount(3);
  await expect(page.getByRole('tabpanel', { name: 'Command' }).getByText(WEB_COMMAND)).toBeVisible();
  expect(new URL(page.url()).searchParams.has('platform')).toBe(false);
});

test('React Native shows both forms and moves every tab set', async ({ page }) => {
  await chooseReactNative(page);

  await expect(platformTab(page, 'React Native')).toHaveCount(3);
  for (const tab of await platformTab(page, 'React Native').all()) {
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }
  await expect(page.getByText(WEB_COMMAND).filter({ visible: true })).toHaveCount(1);
  await expect(await urlForm(page)).toContainText('/r/styles/nativewind-nova/status-indicator.json');
  // Usage opens on the native demo's code, and API reference on the native table.
  await expect(page.getByText('status-indicator-demo.tsx').filter({ visible: true })).toBeVisible();
  await expect(page.getByText("Takes every prop of React Native's").filter({ visible: true })).toBeVisible();
});

test('Uniwind writes &engine=uniwind and the URL form names uniwind-nova', async ({ page }) => {
  await chooseReactNative(page);

  await page.getByRole('tab', { name: 'Uniwind', exact: true }).click();

  await expect(page).toHaveURL(/[?&]platform=react-native&engine=uniwind\b/);
  await expect(await urlForm(page)).toContainText('/r/styles/uniwind-nova/status-indicator.json');
});

test('a reload keeps both, and another page keeps them from storage', async ({ page }) => {
  await chooseReactNative(page);
  await page.getByRole('tab', { name: 'Uniwind', exact: true }).click();
  await expect(page).toHaveURL(/engine=uniwind/);

  await page.reload();
  await waitForHydration(page);
  await expect(platformTab(page, 'React Native').first()).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Uniwind', exact: true })).toHaveAttribute('aria-selected', 'true');

  await page.goto(TWIN);
  await waitForHydration(page);
  await expect(platformTab(page, 'React Native').first()).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Uniwind', exact: true })).toHaveAttribute('aria-selected', 'true');
});

test('a style change keeps the keys and moves the URL form to nativewind-lyra', async ({ page }) => {
  await chooseReactNative(page);

  await page.getByRole('button', { name: /^Style/ }).click();
  await page.getByRole('menuitem', { name: 'Lyra' }).click();

  await expect(page).toHaveURL(/[?&]style=lyra\b/);
  await expect(page).toHaveURL(/[?&]platform=react-native\b/);
  await expect(await urlForm(page)).toContainText('/r/styles/nativewind-lyra/status-indicator.json');
});

test('a page with no twin has no tabs, with React Native stored', async ({ page }) => {
  await page.addInitScript("localStorage.setItem('zui:platform', 'react-native')");

  await page.goto('/docs/components/base/shadcn-cli-tabs');
  await waitForHydration(page);

  await expect(page.getByRole('tabpanel', { name: 'Command' }).getByText('@zui/shadcn-cli-tabs')).toBeVisible();
  await expect(platformTab(page, 'React')).toHaveCount(0);
  await expect(platformTab(page, 'React Native')).toHaveCount(0);
});

test('a native-only page has the React Native tab alone and a Preview that draws', async ({ page }) => {
  await page.goto('/docs/components/base/text');
  await waitForHydration(page);

  await expect(platformTab(page, 'React Native')).toHaveCount(3);
  await expect(platformTab(page, 'React')).toHaveCount(0);
  for (const tab of await platformTab(page, 'React Native').all()) {
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }
  // The Preview stands above every tab set, so the first of the demo's lines on the page is the one it draws.
  await expect(page.getByText('Invoice 1042', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('text-demo.tsx').filter({ visible: true })).toBeVisible();
});

test('a native-only page writes Uniwind into its URL, and a reload keeps it', async ({ page }) => {
  await page.goto('/docs/components/base/text');
  await waitForHydration(page);

  await page.getByRole('tab', { name: 'Uniwind', exact: true }).first().click();
  await expect(page).toHaveURL(/[?&]platform=react-native&engine=uniwind\b/);
  await page.reload();
  await waitForHydration(page);

  await expect(page.getByRole('tab', { name: 'Uniwind', exact: true }).first()).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('the form page, whose item ships no files, installs Field under either engine', async ({ page }) => {
  await page.goto('/docs/components/base/form');
  await waitForHydration(page);
  await platformTab(page, 'React Native').first().click();

  await expect(page.getByRole('heading', { level: 1, name: 'Form', exact: true })).toBeVisible();
  for (const engine of ['NativeWind', 'Uniwind']) {
    await page.getByRole('tab', { name: engine, exact: true }).click();
    await expect(
      page.getByRole('tabpanel', { name: engine, exact: true }).getByText('pnpm dlx shadcn@latest add @zui/field'),
    ).toBeVisible();
  }
});

test('the static HTML holds both tabs', async ({ request }) => {
  const response = await request.get(TWIN);
  expect(response.status()).toBe(200);
  // The highlighter splits a command into one span per token, so the text is read with the tags stripped.
  const text = (await response.text()).replace(/<[^>]*>/g, '');

  expect(text).toContain(WEB_COMMAND);
  expect(text).toContain('/r/styles/nativewind-nova/status-indicator.json');
  expect(text).toContain('Takes every prop of React Native');
});

test('the static HTML draws each tab set once, its headings each with an id of their own', async ({ request }) => {
  const html = await (await request.get(TWIN)).text();
  const count = (slot: string) => html.split(`data-slot="${slot}"`).length - 1;

  expect(count('platform-tabs')).toBe(3);
  expect(count('engine-tabs')).toBe(1);
  expect(count('native-add-command')).toBe(2);
  const ids = [...html.matchAll(/<h[1-6][^>]*\sid="([^"]+)"/g)].map(([, id]) => id);
  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
});

test('a tab press keeps the page where it was', async ({ page }) => {
  await page.goto(`${TWIN}?platform=react-native`);
  await waitForHydration(page);
  const uniwind = page.getByRole('tab', { name: 'Uniwind', exact: true });
  // The tab sits low enough that a jump to the top of the page would move it.
  const box = await uniwind.boundingBox();
  await page.evaluate(`window.scrollTo(0, window.scrollY + ${(box?.y ?? 0) - 200})`);
  const before = Number(await page.evaluate('window.scrollY'));
  expect(before).toBeGreaterThan(0);

  await uniwind.click();
  await expect(page).toHaveURL(/engine=uniwind/);
  await page.evaluate('new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)))');

  expect(Number(await page.evaluate('window.scrollY'))).toBe(before);
});

test('every id on a twin page is unique', async ({ page }) => {
  await page.goto(TWIN);
  await waitForHydration(page);

  const ids = await page
    .locator('[id]')
    .evaluateAll((elements: { id: string }[]) => elements.map((element) => element.id));
  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
});

test("a page's .md prints both tabs under bold React and React Native labels, each engine's install and the demo", async ({
  request,
}) => {
  const text = await (await request.get(`${TWIN}.md`)).text();

  expect(text).toMatch(/^\*\*React\*\*$/m);
  expect(text).toMatch(/^\*\*React Native\*\*$/m);
  expect(text).not.toContain('PlatformTab');
  expect(text).toMatch(/^\*\*NativeWind\*\*$/m);
  expect(text).toMatch(/^\*\*Uniwind\*\*$/m);
  expect(text).toContain('/r/styles/nativewind-nova/status-indicator.json');
  expect(text).toContain('/r/styles/uniwind-nova/status-indicator.json');
  expect(text).toContain('```tsx title="status-indicator-demo.tsx"');
  expect(text).toContain("Takes every prop of React Native's `View`, plus:");
});
