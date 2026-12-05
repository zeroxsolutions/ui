import { readFileSync } from 'node:fs';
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

const { items } = JSON.parse(readFileSync(join(PROJECT, 'registry.json'), 'utf8')) as Registry;
const closure = webClosure(webEntries(UI_ROOT), UI_ROOT);

/** `zod@^4` is `zod`, and `@zeroxsolutions/editor-core@^0.2.0` is `@zeroxsolutions/editor-core`. */
function packageName(dependency: string): string {
  const at = dependency.lastIndexOf('@');
  return at > 0 ? dependency.slice(0, at) : dependency;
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
