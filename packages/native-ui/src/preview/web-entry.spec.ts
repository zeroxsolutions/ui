import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { editorDemoNames } from '@styles/vega/examples';

const DIST = join(__dirname, '../../dist/src');
const PREVIEW_ENTRY = join(__dirname, 'index.ts');
/** The tree the preview's own `@/` resolves to, as each preview app's Metro config points it. */
const DEFAULT_TREE = join(DIST, 'nativewind-vega');
const EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const PLATFORM_EXTENSIONS = ['.web.ts', '.web.tsx'];
/**
 * An `import` or `export ... from` a bundler follows into the chunk that holds the file: a type-only one is
 * erased, and an `import()` gets a chunk of its own.
 */
const STATIC_IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm;
const STYLE_ALIAS = /^@styles\/([^/]+)\/(.*)$/;

/** The style tree `file` sits in, or undefined for a file outside the emitted sources. */
function treeOf(file: string): string | undefined {
  const [tree] = relative(DIST, file).split(sep);
  return file.startsWith(DIST + sep) && tree !== undefined ? join(DIST, tree) : undefined;
}

/** The files `specifier`, imported by `from`, resolves to on the web; none for a package. */
function resolveImport(from: string, specifier: string): string[] {
  const styled = STYLE_ALIAS.exec(specifier);
  let base: string;
  if (styled) base = join(DIST, `nativewind-${styled[1]}`, styled[2] ?? '');
  else if (specifier.startsWith('@/')) base = join(treeOf(from) ?? DEFAULT_TREE, specifier.slice(2));
  else if (specifier.startsWith('.')) base = resolve(dirname(from), specifier);
  else return [];
  const plain = EXTENSIONS.map((extension) => base + extension).find(
    (path) => existsSync(path) && !path.endsWith(sep) && /\.tsx?$/.test(path),
  );
  const web = PLATFORM_EXTENSIONS.map((extension) => base + extension).filter((path) => existsSync(path));
  return [...(plain ? [plain] : []), ...web];
}

/** Every source file `start` reaches through static imports, itself included. */
function staticClosure(start: string): Set<string> {
  const seen = new Set<string>();
  const pending = [start];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(STATIC_IMPORT)) {
      if (specifier !== undefined) pending.push(...resolveImport(file, specifier));
    }
  }
  return seen;
}

/** Whether `file` is part of the web editor: the editor's sources, or a DOM component, which draws inline on the web. */
function isEditor(file: string): boolean {
  return file.includes(`${sep}components${sep}editor${sep}`) || /^\s*['"]use dom['"]/.test(readFileSync(file, 'utf8'));
}

describe("the preview's web entry", () => {
  it('reaches no editor source through a static import, so the editor stays in its own chunk', () => {
    const closure = staticClosure(PREVIEW_ENTRY);

    expect(closure.size).toBeGreaterThan(100);
    expect([...closure].filter(isEditor).map((file) => relative(DIST, file))).toEqual([]);
  });

  it('lists in editorDemoNames every demo that draws an editor', () => {
    const examples = join(DEFAULT_TREE, 'examples');
    const drawsEditor = readdirSync(examples)
      .filter((file) => file.endsWith('-demo.tsx'))
      .filter((file) => [...staticClosure(join(examples, file))].some(isEditor))
      .map((file) => file.replace(/\.tsx$/, ''));

    expect(drawsEditor.length).toBeGreaterThan(0);
    expect([...editorDemoNames].sort()).toEqual(drawsEditor.sort());
  });
});
