import { type Locator, type Page, expect, test } from '@playwright/test';

/**
 * The tag of a case that drives Chromium's own input, such as its touch events: the config runs it in the chromium
 * project only.
 */
export const CHROMIUM_ONLY = '@chromium-only';

/**
 * The tag of a case whose failure Firefox cannot show, as one that needs keys typed faster than the content answers,
 * which Firefox's typing does not reach: the config leaves it out of the firefox project.
 */
export const NOT_FIREFOX = '@not-firefox';

/** The export loads its bundle and its fonts before it draws, which a cold worker can take long over. */
export const DRAWN = { timeout: 30_000 };

/** Where each styling engine's preview export is served; the config's projects carry the engine in their metadata. */
const EXPORT_BASES: Record<string, string> = {
  nativewind: '/native-preview',
  uniwind: '/native-preview-uniwind',
};

/** The style and the colour scheme a demo is drawn in. */
export interface DemoLook {
  /** One of the preview's styles, such as `lyra`; `vega` when omitted. */
  style?: string;
  /** `light` when omitted. */
  theme?: 'light' | 'dark';
}

/**
 * Opens the running project's engine's preview on the demo named `demo`, such as `calendar-demo`, in the style and
 * the scheme `look` names.
 * @param demo - the demo's name, as a link to the preview carries it
 * @throws when the project names no engine whose export is served
 */
export async function openDemo(
  page: Page,
  demo: string,
  { style = 'vega', theme = 'light' }: DemoLook = {},
): Promise<void> {
  const engine = String(test.info().project.metadata['engine']);
  const base = EXPORT_BASES[engine];
  if (base === undefined) throw new Error(`No preview export for the engine "${engine}"`);
  await page.goto(`${base}/index.html?style=${style}&demo=${demo}&theme=${theme}`);
}

/**
 * Presses Tab until `target` holds the focus, as a keyboard user reaches a control.
 * @param target - a control the page's tab order reaches
 */
export async function tabTo(page: Page, target: Locator): Promise<void> {
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused({ timeout: 100 });
  }).toPass();
}

/**
 * The box `target` is laid out in.
 * @throws when `target` is not laid out, as a chart drawn with no size is
 */
export async function boxOf(target: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await target.boundingBox();
  if (box === null) throw new Error('The element is not laid out');
  return box;
}
