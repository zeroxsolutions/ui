/**
 * Writes one shadcn registry per engine and style, to `dist/r/styles/<engine>-<style>/`, from the
 * engine-neutral `registry.json` and sources. Each registry's sources are emitted into a temporary
 * registry, which `shadcn build` turns into the served JSON and `shadcn registry validate` checks.
 * The same sources, and the files the theme item writes, also go to `dist/src/<engine>-<style>/` laid
 * out as an app holds them after `shadcn add`, with the demos of `src/examples` beside them in
 * `examples/`, for the native preview to import through `@/`. Each such tree also holds the web editor's
 * modules a native editor draws in a DOM component, at `components/editor/web/`, with the CSS they are
 * drawn with in that style, and a `css.d.ts` that lets the DOM component import it.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import type { Registry, RegistryItem } from 'shadcn/schema';
import { compileContentCss } from '../src/build/content-css.ts';
import { aliasImports, emitSource, type UpstreamStyle } from '../src/build/emit.ts';
import { appPath, nativewindGlobalCss, type CssTree } from '../src/build/sources.ts';
import { parseSlotMap, type SlotMap } from '../src/build/slot-map.ts';
import { STYLES, styleSheetIds, type Style } from '../src/build/style-sheet.ts';
import {
  STATUS_TOKENS,
  parseRadiusScale,
  themeItem,
  themeRadius,
  type RadiusScale,
  type UpstreamColors,
} from '../src/build/theme.ts';
import type { Engine } from '../src/build/translate.ts';
import { rewriteWebImports, WEB_ROOT, webClosure, withPortalContainer } from '../src/build/web-closure.ts';

const PROJECT = resolve(import.meta.dirname, '..');

/** The path of `file` in shadcn-upstream's snapshot. */
function snapshot(file: string): string {
  return fileURLToPath(import.meta.resolve(`@zeroxsolutions/shadcn-upstream/snapshot/${file}`));
}
const SOURCE_ROOT = 'src/';
/** The demos, written as an app writes them; their `@/` resolves to the tree they are copied into. */
const EXAMPLES = join(PROJECT, 'src/examples');
/** The declaration of a stylesheet import, which a tree's DOM component makes. */
const CSS_DECLARATION = join(PROJECT, 'src/css.d.ts');
const SPEC_FILE = /\.spec\.[jt]sx?$/;

const ENGINES = ['nativewind', 'uniwind'] as const satisfies readonly Engine[];

/** The `@zeroxsolutions/ui` package, whose web editor the native editors draw. */
const UI_ROOT = dirname(fileURLToPath(import.meta.resolve('@zeroxsolutions/ui/package.json')));
/** The modules of the web editor a native editor imports, under the web registry's `registry/bases/base-ui`. */
const WEB_ENTRIES = [
  ...readdirSync(join(UI_ROOT, 'registry/bases/base-ui/editor/native'))
    .filter((file) => file.endsWith('.ts') && !SPEC_FILE.test(file))
    .map((file) => `editor/native/${file}`),
  'editor/document/react/document-editor.tsx',
  'editor/document/react/document-viewer.tsx',
  'editor/profiles/email/email-editor.tsx',
  'editor/profiles/email/email-preview.tsx',
  'editor/profiles/sms/sms-editor.tsx',
  'editor/document/features/index.ts',
  'editor/document/features/presets/index.ts',
  'editor/document/uploads/index.ts',
];
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;

// tailwind-merge 3 knows only Tailwind 4's class names, and NativeWind 4 runs on Tailwind 3.
const PINNED_RANGES = {
  nativewind: { 'tailwind-merge': '^2' },
  uniwind: { 'tailwind-merge': '^3' },
} as const satisfies Record<Engine, Readonly<Record<string, string>>>;

/**
 * The version of each native package in the Expo SDK this package is built on. `shadcn add` passes an
 * item's dependencies to `expo install` after `--`, which skips Expo's own version choice
 * (shadcn-ui/ui#11275), so a bare name would install the newest SDK's package.
 */
const SDK_VERSIONS = JSON.parse(
  readFileSync(fileURLToPath(import.meta.resolve('expo/bundledNativeModules.json')), 'utf8'),
) as Readonly<Record<string, string>>;

/**
 * The range an item that imports `engine` declares it at: from the exact version this package's
 * devDependencies pin, which the specs and the install check ran against, up to its next major.
 * @throws {Error} `<engine> is not pinned to an exact version in devDependencies` otherwise
 */
function engineRange(engine: Engine, devDependencies: Readonly<Record<string, string>>): string {
  const version = devDependencies[engine];
  if (version === undefined || !EXACT_VERSION.test(version)) {
    throw new Error(`${engine} is not pinned to an exact version in devDependencies`);
  }
  return `${engine}@^${version}`;
}

/** The engine's own file, such as `icon.uniwind.tsx`, when the source has one, else the shared file. */
function sourceFor(path: string, engine: Engine): string {
  const engineFile = path.replace(/(\.[jt]sx?)$/, `.${engine}$1`);
  return existsSync(join(PROJECT, engineFile)) ? engineFile : path;
}

/** The style the registry's sources are emitted in, and the slots of the styles beside it. */
interface StyleSlots extends UpstreamStyle {
  otherStyles: readonly SlotMap[];
}

/** Writes `content` to `path`, making its folders. */
function writeFileWithFolders(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/**
 * The source at `path`, such as `src/registry/ui/button.tsx`, as `engine` in `style` emits it: its slots
 * translated and its relative imports aliased.
 * @param radius - the theme's `--radius` for `engine`, which a slot's radius less a length is computed from
 */
function emitFile(path: string, engine: Engine, style: StyleSlots, radius: string): string {
  const sourcePath = sourceFor(path, engine);
  const source = readFileSync(join(PROJECT, sourcePath), 'utf8');
  return aliasImports(
    emitSource(source, style, engine, sourcePath, style.otherStyles, radius),
    path.slice(SOURCE_ROOT.length).replace(/^registry\//, ''),
  );
}

/**
 * The native editors' sources, which each tree holds before any registry item lists them: their items carry
 * the web closure they import, and come once that closure is published with them.
 */
const EDITOR_SOURCES = [
  'src/registry/components/editor/address-panel.tsx',
  'src/registry/components/editor/align-panel.tsx',
  'src/registry/components/editor/block-type-panel.tsx',
  'src/registry/components/editor/color-panel.tsx',
  'src/registry/components/editor/content-features.ts',
  'src/registry/components/editor/document-editor.tsx',
  'src/registry/components/editor/document-viewer.tsx',
  'src/registry/components/editor/editor-block-menu.tsx',
  'src/registry/components/editor/editor-content.tsx',
  'src/registry/components/editor/editor-keyboard-dock.tsx',
  'src/registry/components/editor/editor-menu.tsx',
  'src/registry/components/editor/editor-panel.tsx',
  'src/registry/components/editor/editor-panels.tsx',
  'src/registry/components/editor/editor-presets-panel.tsx',
  'src/registry/components/editor/editor-slash-menu.tsx',
  'src/registry/components/editor/editor-toolbar.tsx',
  'src/registry/components/editor/email-editor.tsx',
  'src/registry/components/editor/email-preview-frame.tsx',
  'src/registry/components/editor/email-preview.tsx',
  'src/registry/components/editor/layout-panel.tsx',
  'src/registry/components/editor/link-panel.tsx',
  'src/registry/components/editor/sms-editor.tsx',
  'src/registry/components/editor/upload-panel.tsx',
  'src/registry/components/editor/variable-menu.tsx',
  'src/registry/hooks/use-editor-layout.ts',
  'src/registry/lib/content-focus.ts',
  'src/registry/lib/editor-anchor.ts',
  'src/registry/lib/editor-block-menu-icons.ts',
  'src/registry/lib/editor-bridge.ts',
  'src/registry/lib/editor-portal-container.ts',
  'src/registry/lib/editor-preset-icons.ts',
  'src/registry/lib/editor-slash-icons.ts',
  'src/registry/lib/editor-toolbar-controls.ts',
  'src/registry/lib/editor-words.ts',
  'src/registry/lib/family-context.ts',
  'src/registry/lib/native-uploads.ts',
  'src/registry/lib/open-link.ts',
];

/**
 * {@link EDITOR_SOURCES}, checked against `registry`.
 * @throws {Error} `<path> is listed by a registry item; drop it from EDITOR_SOURCES` once an item lists one
 */
function editorSources(registry: Registry): readonly string[] {
  const listed = new Set(registry.items.flatMap((item) => (item.files ?? []).map((file) => file.path)));
  for (const path of EDITOR_SOURCES) {
    if (listed.has(path)) throw new Error(`${path} is listed by a registry item; drop it from EDITOR_SOURCES`);
  }
  return EDITOR_SOURCES;
}

/**
 * @param enginePackage - the dependency an item whose emitted source imports `engine` declares, from
 * {@link engineRange}
 * @param radius - the theme's `--radius` for `engine`, which a slot's radius less a length is computed from
 * @param sourcesRoot - the app-shaped folder each emitted file is also written to, at its {@link appPath}
 */
function emitItem(
  item: RegistryItem,
  engine: Engine,
  enginePackage: string,
  style: StyleSlots,
  radius: string,
  registryRoot: string,
  sourcesRoot: string,
): RegistryItem {
  const pins: Readonly<Record<string, string>> = { ...SDK_VERSIONS, ...PINNED_RANGES[engine] };
  let importsEngine = false;
  const files = (item.files ?? []).map((file) => {
    const registryPath = file.path.slice(SOURCE_ROOT.length);
    const emitted = emitFile(file.path, engine, style, radius);
    importsEngine ||= emitted.includes(`from '${engine}'`);

    writeFileWithFolders(join(registryRoot, registryPath), emitted);
    writeFileWithFolders(join(sourcesRoot, appPath({ ...file, path: registryPath })), emitted);
    return { ...file, path: registryPath };
  });

  const dependencies = (item.dependencies ?? []).map((name) => (pins[name] ? `${name}@${pins[name]}` : name));
  if (importsEngine) dependencies.push(enginePackage);
  return { ...item, ...(dependencies.length > 0 ? { dependencies } : {}), files };
}

/**
 * Lays the generated theme over the `theme` entry of `registry.json`, writing each file it generates
 * into the temporary registry for `shadcn build` to read, and into `sourcesRoot` where an app holds it.
 * NativeWind's theme writes no file of its own but changes the app's `global.css` and Tailwind config,
 * so `sourcesRoot` gets that `global.css` and the config's `theme` as `tailwind-theme.json`.
 */
function withTheme(
  item: RegistryItem,
  theme: RegistryItem,
  engine: Engine,
  registryRoot: string,
  sourcesRoot: string,
): RegistryItem {
  const generated = (theme.files ?? []).map(({ content = '', ...file }) => {
    writeFileWithFolders(join(registryRoot, file.path), content);
    writeFileWithFolders(join(sourcesRoot, appPath(file)), content);
    return file;
  });
  if (engine === 'nativewind') {
    writeFileWithFolders(join(sourcesRoot, 'global.css'), nativewindGlobalCss((theme.css ?? {}) as CssTree));
    const tailwindTheme: unknown = theme.tailwind?.config?.theme ?? {};
    writeFileWithFolders(join(sourcesRoot, 'tailwind-theme.json'), `${JSON.stringify(tailwindTheme, null, 2)}\n`);
  }
  return { ...item, ...theme, files: [...(item.files ?? []), ...generated] };
}

/**
 * The files of the web closure of {@link WEB_ENTRIES} as each tree holds them, by their path under
 * {@link WEB_ROOT}. The style's slots stay in them: the web's sheets draw them in the DOM component. Each popup
 * mounts in the content's portal container ({@link withPortalContainer}), where those sheets reach it.
 */
function webClosureFiles(): ReadonlyMap<string, string> {
  const sources = join(UI_ROOT, 'registry/bases/base-ui');
  return new Map(
    webClosure(WEB_ENTRIES, UI_ROOT).files.map((file) => [
      file,
      withPortalContainer(rewriteWebImports(readFileSync(join(sources, file), 'utf8'), file), file),
    ]),
  );
}

/**
 * Builds and validates the registry of `engine` in `styleName` into `dist/r/styles/<engine>-<style>/`,
 * and writes its sources to `dist/src/<engine>-<style>/`, the web closure among them with a
 * `content-style.ts` naming the style.
 * Every style takes the same theme, from the neutral colours and the site's radius scale, since no
 * style sheet defines a token of its own.
 */
function buildRegistry(
  engine: Engine,
  enginePackage: string,
  styleName: Style,
  style: StyleSlots,
  registry: Registry,
  colors: UpstreamColors,
  radii: RadiusScale,
  webFiles: ReadonlyMap<string, string>,
): void {
  const registryRoot = mkdtempSync(join(tmpdir(), `zui-${engine}-${styleName}-`));
  const sourcesRoot = join(PROJECT, 'dist/src', `${engine}-${styleName}`);
  try {
    const items = registry.items.map((item) => {
      const emitted = emitItem(
        item,
        engine,
        enginePackage,
        style,
        themeRadius(colors, engine),
        registryRoot,
        sourcesRoot,
      );
      return item.name === 'theme'
        ? withTheme(emitted, themeItem(colors, radii, STATUS_TOKENS, engine), engine, registryRoot, sourcesRoot)
        : emitted;
    });
    for (const path of editorSources(registry)) {
      const emitted = emitFile(path, engine, style, themeRadius(colors, engine));
      writeFileWithFolders(join(sourcesRoot, appPath({ path: path.slice(SOURCE_ROOT.length), type: '' })), emitted);
    }
    writeFileSync(join(registryRoot, 'registry.json'), `${JSON.stringify({ ...registry, items }, null, 2)}\n`);
    cpSync(EXAMPLES, join(sourcesRoot, 'examples'), { recursive: true, filter: (path) => !SPEC_FILE.test(path) });
    cpSync(CSS_DECLARATION, join(sourcesRoot, 'css.d.ts'));
    for (const [file, content] of webFiles) writeFileWithFolders(join(sourcesRoot, WEB_ROOT, file), content);
    writeFileWithFolders(
      join(sourcesRoot, WEB_ROOT, 'content-style.ts'),
      `export const CONTENT_STYLE = '${styleName}';\n`,
    );

    const output = join(PROJECT, 'dist/r/styles', `${engine}-${styleName}`);
    execFileSync('shadcn', ['build', '-o', output], { cwd: registryRoot, stdio: 'inherit' });
    execFileSync('shadcn', ['registry', 'validate'], { cwd: registryRoot, stdio: 'inherit' });
  } finally {
    rmSync(registryRoot, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const registry = JSON.parse(readFileSync(join(PROJECT, 'registry.json'), 'utf8')) as Registry;
  const { devDependencies } = JSON.parse(readFileSync(join(PROJECT, 'package.json'), 'utf8')) as {
    devDependencies: Record<string, string>;
  };
  const slotsByStyle = new Map(
    STYLES.map((style) => [
      style,
      parseSlotMap(
        styleSheetIds(style)
          .map((id) => readFileSync(fileURLToPath(import.meta.resolve(id)), 'utf8'))
          .join('\n'),
      ),
    ]),
  );
  const colors = JSON.parse(readFileSync(snapshot('colors-neutral.json'), 'utf8')) as UpstreamColors;
  const radii = parseRadiusScale(readFileSync(snapshot('globals.css'), 'utf8'));
  const webFiles = webClosureFiles();

  rmSync(join(PROJECT, 'dist/r'), { recursive: true, force: true });
  rmSync(join(PROJECT, 'dist/src'), { recursive: true, force: true });
  for (const [styleName, slots] of slotsByStyle) {
    const otherStyles = [...slotsByStyle].flatMap(([other, otherSlots]) => (other === styleName ? [] : [otherSlots]));
    for (const engine of ENGINES) {
      buildRegistry(
        engine,
        engineRange(engine, devDependencies),
        styleName,
        { name: styleName, slots, otherStyles },
        registry,
        colors,
        radii,
        webFiles,
      );
    }
    // Every engine's tree holds the same closure, so one compile serves them all.
    const contentCss = await compileContentCss(
      styleName,
      join(PROJECT, 'dist/src', `${ENGINES[0]}-${styleName}`, WEB_ROOT),
    );
    for (const engine of ENGINES) {
      writeFileSync(join(PROJECT, 'dist/src', `${engine}-${styleName}`, WEB_ROOT, 'content.css'), contentCss);
    }
  }
}

await main();
