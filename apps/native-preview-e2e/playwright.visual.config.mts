import { join } from 'node:path';

import { workspaceRoot } from '@nx/devkit';
import { defineConfig, devices } from '@playwright/test';

import { ENGINES, PREVIEW_SERVER, baseURL } from './playwright.config.mjs';

/** The styles every native item is drawn in. */
const STYLES = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'];

/** The colour schemes every capture is taken in, as the preview's `?theme=` offers them. */
const THEMES = ['light', 'dark'] as const;

/** The tag of a screen captured in every engine and style; the rest are captured in `EVERY_SCREEN_STYLES` only. */
const EVERY_LOOK_TAG = /@every-look/;

/** The engine and styles whose projects capture every screen, not only the `@every-look` ones. */
const EVERY_SCREEN_ENGINE = 'nativewind';
const EVERY_SCREEN_STYLES = ['vega', 'lyra'];

/**
 * The visual regression suite of the native editors: each `*.visual.ts` captures the preview export's screens and
 * compares them with the references under `visual-baselines/`. Apart from `playwright.config.mts`, whose specs
 * assert behaviour, so a run here fails only for how something looks. One project per engine, style and scheme.
 */
export default defineConfig({
  testDir: './src/visual',
  testMatch: '**/*.visual.ts',
  // A failed comparison writes the reference, the capture and their diff under the workspace's `test-output/visual`,
  // the one directory CI uploads for every project's visual suite.
  outputDir: join(workspaceRoot, 'test-output/visual/native-preview-e2e'),
  // Linux references are committed and compared in CI; a run on another platform writes and compares its own beside
  // them, which `.gitignore` keeps out of the tree.
  snapshotDir: './visual-baselines',
  snapshotPathTemplate: '{snapshotDir}/{testFilePath}/{arg}-{projectName}-{platform}{ext}',
  // With the default, every case of the one spec file falls in the same `--shard`.
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  // A capture that differs on a second try is a capture that cannot be trusted, so none is retried.
  retries: 0,
  reporter: [['list'], ['./src/test/interrupt-on-sigterm.ts']],
  // A case opens an editor, acts on it and waits for two equal captures in a row, which outlasts the 30s default on a
  // loaded runner.
  timeout: 60_000,
  expect: {
    // Two equal captures in a row of a page whose editor still loads its images and fonts can take longer than 5s.
    timeout: 15_000,
    toHaveScreenshot: {
      // The reference and the capture come from one browser build on one machine image, so a pixel that differs is a
      // change. `threshold` is pixelmatch's colour tolerance, and a light theme's muted fill or border hairline sits
      // nearer the white page than any tolerance, and a radius moved by one step changes only a few dozen pixels at a
      // corner, which any ratio over the whole capture would let through.
      threshold: 0,
      maxDiffPixels: 0,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
    },
  },
  use: {
    baseURL,
    trace: 'off',
  },
  webServer: PREVIEW_SERVER,
  projects: ENGINES.flatMap((engine) =>
    STYLES.flatMap((style) =>
      THEMES.map((theme) => ({
        name: `${engine}-${style}-${theme}`,
        metadata: {
          engine,
          style,
          theme,
          // What a page reaches outside the test server is answered with these, so a capture never waits on, or
          // changes with, a host this repository does not control. `packages/ui`'s visual suite answers with the same.
          standInImage: join(workspaceRoot, 'packages/ui/test/visual-stand-in.svg'),
          standInFont: join(
            workspaceRoot,
            'packages/ui/node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
          ),
        },
        ...(engine === EVERY_SCREEN_ENGINE && EVERY_SCREEN_STYLES.includes(style) ? {} : { grep: EVERY_LOOK_TAG }),
        use: {
          ...devices['Desktop Chrome'],
          // The viewer's own preferences, which the items' styles and hooks answer: still, and in this scheme.
          reducedMotion: 'reduce' as const,
          colorScheme: theme,
          deviceScaleFactor: 1,
          locale: 'en-US',
          timezoneId: 'UTC',
          launchOptions: {
            // With Chromium's partial raster on, its default, a toolbar or a menu drew one of two pictures run to run,
            // a level or a few apart at corners and glyph edges.
            args: ['--disable-partial-raster'],
          },
        },
      })),
    ),
  ),
});
