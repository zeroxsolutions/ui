import { type PlaywrightTestConfig, defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

/** Where `PREVIEW_SERVER` answers, unless `BASE_URL` points the suites at another server. */
export const baseURL = process.env['BASE_URL'] || 'http://localhost:8790';

/** `CHROMIUM_ONLY` in `src/test/preview.ts`: a case driving Chromium's own input, left out of the other browsers. */
const CHROMIUM_ONLY_TAG = /@chromium-only/;

/** `NOT_FIREFOX` in `src/test/preview.ts`, or `CHROMIUM_ONLY`: a case left out of Firefox. */
const NOT_FIREFOX_TAG = /@chromium-only|@not-firefox/;

/** The styling engines whose preview exports the suite opens; `openDemo` reads the project's `engine`. */
export const ENGINES = ['nativewind', 'uniwind'];

/** Serves both preview exports, which the e2e and the visual suites open. */
export const PREVIEW_SERVER = {
  command: 'pnpm exec nx run @zeroxsolutions/native-preview:serve-static',
  // Both exports sit in the one public folder, under `/native-preview/` and `/native-preview-uniwind/`; `/` answers 404.
  url: 'http://localhost:8790/native-preview/',
  // A server left on 8790 by an earlier run serves an older export than the one just made, and the suite
  // passes against it. A held port fails the run instead.
  reuseExistingServer: false,
  cwd: workspaceRoot,
  // Starting includes the export when its cache misses; the 60s default is timed for a server that only boots.
  timeout: 300_000,
  // Unset, Playwright SIGKILLs nx and the server nx started keeps port 8790, so the next run is refused.
  gracefulShutdown: { signal: 'SIGINT', timeout: 10_000 },
} satisfies PlaywrightTestConfig['webServer'];

const preset = nxE2EPreset(import.meta.dirname, { testDir: './src' });

export default defineConfig({
  ...preset,
  reporter: [...(Array.isArray(preset.reporter) ? preset.reporter : []), ['./src/test/interrupt-on-sigterm.ts']],
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  webServer: PREVIEW_SERVER,
  projects: ENGINES.flatMap((engine) => [
    {
      name: `${engine}-chromium`,
      metadata: { engine },
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: `${engine}-firefox`,
      metadata: { engine },
      use: { ...devices['Desktop Firefox'] },
      grepInvert: NOT_FIREFOX_TAG,
    },
    {
      name: `${engine}-webkit`,
      metadata: { engine },
      use: { ...devices['Desktop Safari'] },
      grepInvert: CHROMIUM_ONLY_TAG,
    },
  ]),
});
