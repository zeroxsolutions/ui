import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Registry, RegistryItem } from 'shadcn/schema';
import { appPath } from './sources';
import { WEB_STYLE_FILES, webClosure, webEntries, webItemFile } from './web-closure';

const PROJECT = join(__dirname, '../..');
const UI_ROOT = dirname(require.resolve('@zeroxsolutions/ui/package.json'));

/** The item that carries the web closure, whose files build-registry adds to it per style. */
const EDITOR_CONTENT = 'editor-content';
const EDITOR_ITEMS = [EDITOR_CONTENT, 'editor-chrome', 'document-editor', 'email-editor', 'sms-editor'];
/** Every app the items install into already holds React, as every native item takes for granted. */
const HOST_PACKAGES: ReadonlySet<string> = new Set(['react']);
/**
 * What Expo bundles a `'use dom'` component with, on iOS and Android as on web. A blank app has none of them, and an
 * Expo Router app has them already.
 */
const DOM_COMPONENT_PACKAGES = ['@expo/metro-runtime', 'react-dom', 'react-native-web'];

const { items } = JSON.parse(readFileSync(join(PROJECT, 'registry.json'), 'utf8')) as Registry;
const closure = webClosure(webEntries(UI_ROOT), UI_ROOT);

/** `zod@^4` is `zod`, and `@zeroxsolutions/editor-core@^0.2.0` is `@zeroxsolutions/editor-core`. */
function packageName(dependency: string): string {
  const at = dependency.lastIndexOf('@');
  return at > 0 ? dependency.slice(0, at) : dependency;
}

/** `@types/react-dom` for `react-dom`, and `@types/scope__name` for `@scope/name`, as DefinitelyTyped names them. */
function typesPackageOf(name: string): string {
  return `@types/${name.startsWith('@') ? name.slice(1).replace('/', '__') : name}`;
}

/** Whether `name`, as `@zeroxsolutions/ui` resolves it, carries its own declarations, so a host needs no `@types`. */
function shipsTypes(name: string): boolean {
  const root = join(UI_ROOT, 'node_modules', name);
  const manifest = readFileSync(join(root, 'package.json'), 'utf8');
  const { types, typings } = JSON.parse(manifest) as { types?: string; typings?: string };
  return (
    types !== undefined || typings !== undefined || manifest.includes('"types"') || existsSync(join(root, 'index.d.ts'))
  );
}

/** Where each file of `item` lands in an app, the closure among them for the item that carries it. */
function writtenPaths(item: RegistryItem): string[] {
  const listed = (item.files ?? []).map((file) => appPath({ ...file, path: file.path.slice('src/'.length) }));
  if (item.name !== EDITOR_CONTENT) return listed;
  return [...listed, ...[...closure.files, ...WEB_STYLE_FILES].map((file) => appPath(webItemFile(file)))];
}

describe('the native editor items', () => {
  it('every package the closure imports is a dependency of editor-content', () => {
    const declared = new Set((items.find((item) => item.name === EDITOR_CONTENT)?.dependencies ?? []).map(packageName));

    expect(closure.packages.length).toBeGreaterThan(0);
    expect(closure.packages.filter((name) => !HOST_PACKAGES.has(name) && !declared.has(name))).toEqual([]);
  });

  it('declares what its DOM component is bundled with, which a blank app lacks', () => {
    const declared = new Set((items.find((item) => item.name === EDITOR_CONTENT)?.dependencies ?? []).map(packageName));

    expect(DOM_COMPONENT_PACKAGES.filter((name) => !declared.has(name))).toEqual([]);
  });

  it('declares the types of each package the closure imports that ships none, for a host that type checks', () => {
    const item = items.find((candidate) => candidate.name === EDITOR_CONTENT);
    const declared = new Set((item?.dependencies ?? []).map(packageName));
    const untyped = closure.packages.filter((name) => !HOST_PACKAGES.has(name) && !shipsTypes(name));

    expect(untyped).toContain('react-dom');
    expect(untyped.map(typesPackageOf).filter((types) => !declared.has(types))).toEqual([]);
  });

  it("pins react-dom's types at the minor of the react-dom the SDK installs", () => {
    const sdk = JSON.parse(readFileSync(require.resolve('expo/bundledNativeModules.json'), 'utf8')) as Record<
      string,
      string
    >;
    const minorOf = (version: string) => /(\d+)\.(\d+)/.exec(version)?.slice(1, 3).join('.');
    const types = items
      .find((candidate) => candidate.name === EDITOR_CONTENT)
      ?.dependencies?.find((dependency) => packageName(dependency) === '@types/react-dom');

    expect(types).toMatch(/^@types\/react-dom@\d+\.\d+\.\d+$/);
    expect(minorOf(types ?? '')).toBe(minorOf(sdk['react-dom'] ?? ''));
  });

  it('no editor item writes a file the native ui items write', () => {
    const writers = new Map<string, string[]>();
    for (const item of items) {
      for (const path of writtenPaths(item)) writers.set(path, [...(writers.get(path) ?? []), item.name]);
    }
    const editorPaths = items.filter((item) => EDITOR_ITEMS.includes(item.name)).flatMap(writtenPaths);

    expect(EDITOR_ITEMS.filter((name) => !items.some((item) => item.name === name))).toEqual([]);
    expect(editorPaths.length).toBeGreaterThan(closure.files.length);
    expect(
      editorPaths.flatMap((path) => {
        const names = writers.get(path) ?? [];
        return names.length > 1 ? [`${path}: ${names.join(', ')}`] : [];
      }),
    ).toEqual([]);
  });
});
