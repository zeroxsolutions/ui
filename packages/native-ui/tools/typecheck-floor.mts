/**
 * Type checks each tree `build-registry` writes to `dist/src/<engine>-<style>/` as an app on the oldest
 * React Native the items support holds it: `tsconfig.floor.json` is an Expo app's config, and the
 * workspace's own `react-native`, Reanimated and worklets are that version's packages. Each tree is its own
 * program, because its `@/` names that tree's root. Prints every error and a count per tree, and exits 1
 * when any tree has an error.
 */
import { readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { WEB_ROOT } from '../src/build/web-closure.ts';

const PROJECT = resolve(import.meta.dirname, '..');
const TREES = join(PROJECT, 'dist/src');
const CONFIG = join(PROJECT, 'tsconfig.floor.json');

const formatHost: ts.FormatDiagnosticsHost = {
  getCanonicalFileName: (fileName) => fileName,
  getCurrentDirectory: () => PROJECT,
  getNewLine: () => '\n',
};

/**
 * The floor's compiler options, read from `tsconfig.floor.json` and the config it extends.
 * @throws {Error} with the config's diagnostics when it cannot be read
 */
function floorOptions(): ts.CompilerOptions {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    CONFIG,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(ts.formatDiagnostics([diagnostic], formatHost));
      },
    },
  );
  if (parsed === undefined) throw new Error(`${CONFIG} could not be read`);
  if (parsed.errors.length > 0) throw new Error(ts.formatDiagnostics(parsed.errors, formatHost));
  return parsed.options;
}

/** The errors of one tree, `dist/src/<tree>`, its `@/` resolved to its own root. */
function treeDiagnostics(tree: string, options: ts.CompilerOptions): readonly ts.Diagnostic[] {
  const root = join(TREES, tree);
  const engine = tree.slice(0, tree.indexOf('-'));
  // The web closure holds no React Native and, but for content-style.ts, is the same in every tree;
  // tsconfig.examples.json checks it, and a tree's program here takes only the modules of it that a
  // native item imports.
  const web = join(root, WEB_ROOT);
  const rootNames = [
    join(PROJECT, `src/${engine}-env.d.ts`),
    ...ts.sys.readDirectory(root, ['.ts', '.tsx']).filter((file) => !file.startsWith(`${web}/`)),
  ];
  const program = ts.createProgram(rootNames, {
    ...options,
    paths: { ...options.paths, '@/*': [`${root}/*`] },
  });
  return ts.getPreEmitDiagnostics(program);
}

const options = floorOptions();
const trees = readdirSync(TREES).sort();
let total = 0;
for (const tree of trees) {
  const diagnostics = treeDiagnostics(tree, options);
  if (diagnostics.length > 0) process.stdout.write(ts.formatDiagnostics(diagnostics, formatHost));
  process.stdout.write(`${relative(PROJECT, join(TREES, tree))}: ${diagnostics.length} errors\n`);
  total += diagnostics.length;
}
process.stdout.write(`${trees.length} trees, ${total} errors\n`);
if (total > 0) process.exitCode = 1;
