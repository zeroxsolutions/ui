import { expectDocumentLoadsAcrossZones } from './test/cross-zone-links';
import { expect, test } from './test/fixtures';
import { waitForHydration } from './test/hydrated';

/** Whether `pathname` is a page this app serves, `/docs/editor` and under it being the editor zone's. */
function isRegistryUiPage(pathname: string): boolean {
  return pathname !== '/docs/editor' && !pathname.startsWith('/docs/editor/');
}

test('/docs renders the introduction page', async ({ page }) => {
  await page.goto('/docs');

  await expect(page.getByRole('heading', { level: 1, name: 'Introduction' })).toBeVisible();
});

test("a docs page's title carries the site's suffix", async ({ page }) => {
  await page.goto('/docs');

  await expect(page).toHaveTitle('Introduction - ZUI');
});

test("the components page's editor links load the editor zone as documents", async ({ page }) => {
  // Each editor link is a document load, and the page lists every editor item.
  test.setTimeout(270_000);
  await expectDocumentLoadsAcrossZones(page, '/docs/components', isRegistryUiPage);
});

test.describe('on a phone-width header', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the menu's Editor section links into the editor zone with plain anchors", async ({ page }) => {
    await page.goto('/docs');

    const menu = page.getByRole('button', { name: 'Menu', exact: true }).filter({ visible: true });
    await waitForHydration(page);
    await menu.click();
    const links = page.getByRole('dialog').getByRole('link');
    await expect(links.first()).toBeVisible();
    const anchors = await links.evaluateAll((elements: { getAttribute(name: string): string | null }[]) =>
      elements.map((element) => ({ href: element.getAttribute('href') ?? '', target: element.getAttribute('target') })),
    );
    const editorTargets = anchors.filter(({ href }) => /^\/docs\/editor(\/|$)/.test(href)).map(({ target }) => target);
    expect(editorTargets.length).toBeGreaterThan(0);
    expect(editorTargets.filter((target) => target === '_blank')).toEqual([]);
  });
});

test('a link into the React Native installation opens the tab at its heading', async ({ page }) => {
  await page.goto('/docs/installation?platform=react-native#add-a-portal-host');

  await expect(page.getByRole('heading', { name: 'Add a portal host' })).toBeInViewport();
});

test("the installation's Uniwind tab says how to write Uniwind's types before a typecheck", async ({ page }) => {
  await page.goto('/docs/installation');
  await waitForHydration(page);

  await page.getByRole('tab', { name: 'React Native', exact: true }).click();
  await expect(page).toHaveURL(/[?&]platform=react-native\b/);
  await page.getByRole('tab', { name: 'Uniwind', exact: true }).first().click();

  await expect(page.getByText('npx uniwind generate-artifacts --css ./global.css')).toBeVisible();
});

test.describe('beside the table of contents', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a table of contents entry for a heading in the hidden tab opens that tab and scrolls to it', async ({
    page,
  }) => {
    await page.goto('/docs/components/base/status-indicator');
    await waitForHydration(page);
    const react = page.getByRole('tab', { name: 'React', exact: true }).last();
    await expect(react).toHaveAttribute('aria-selected', 'true');

    // The API reference's React table comes first, so the second entry is the React Native one.
    await page
      .getByRole('navigation', { name: 'On this page' })
      .getByRole('link', { name: 'StatusIndicator', exact: true })
      .nth(1)
      .click();

    await expect(page.getByRole('tab', { name: 'React Native', exact: true }).last()).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(
      page.getByRole('tabpanel', { name: 'React Native' }).last().getByRole('heading', { name: 'StatusIndicator' }),
    ).toBeInViewport();
  });
});
