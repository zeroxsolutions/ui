/**
 * The web editor's modules a native editor draws in a DOM component, read from `packages/ui` and emitted
 * as they are into each native tree at {@link WEB_ROOT}, with their alias rewritten to that folder.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';

/** Where the web closure sits in an emitted tree, under the tree's `@/`. */
export const WEB_ROOT = 'components/editor/web';

/** The web registry's alias for its own sources, which the closure is read from. */
const WEB_ALIAS = '@/registry/bases/base-ui/';
const WEB_SOURCES = 'registry/bases/base-ui';

/** A module specifier, with where its text sits in the source, inside its quotes. */
interface Specifier {
  text: string;
  start: number;
  end: number;
}

/**
 * Every module `source` imports, re-exports or loads with `import()`, type-only ones included, since an
 * emitted tree is type checked.
 */
function specifiersOf(source: string, file: string): Specifier[] {
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, kind);
  const found: Specifier[] = [];
  const add = (node: ts.Node | undefined): void => {
    if (node === undefined || !ts.isStringLiteral(node)) return;
    found.push({ text: node.text, start: node.getStart(sourceFile) + 1, end: node.getEnd() - 1 });
  };
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) add(node.moduleSpecifier);
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) add(node.arguments[0]);
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) add(node.argument.literal);
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

/** `@base-ui/react/button` is `@base-ui/react`, and `react-dom/client` is `react-dom`. */
function packageOf(specifier: string): string {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');
}

/**
 * The file `specifier` names from `from`, as a bundler resolves an import written without its extension.
 * @throws {Error} when it names no file
 */
function fileOf(specifier: string, from: string, sources: string): string {
  const base = specifier.startsWith(WEB_ALIAS)
    ? join(sources, specifier.slice(WEB_ALIAS.length))
    : resolve(dirname(from), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')];
  const file = candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
  if (file === undefined) throw new Error(`${relative(sources, from)} imports ${specifier}, which names no file`);
  return file;
}

/**
 * Every file the `entries` reach through their imports, and every package they import.
 * @param entries - files under the web registry's sources (`registry/bases/base-ui`), such as
 * `editor/profiles/email/email-editor.tsx`
 * @param uiRoot - the `@zeroxsolutions/ui` package's folder
 * @returns `files` under the web registry's sources, the entries among them, and `packages` by name, a
 * subpath import folded into its package; both sorted
 * @throws {Error} when an import names no file, names one outside the web registry's sources, or takes a
 * `@/` alias other than the web registry's
 */
export function webClosure(
  entries: readonly string[],
  uiRoot: string,
): { files: readonly string[]; packages: readonly string[] } {
  const sources = join(uiRoot, WEB_SOURCES);
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string): void => {
    const path = relative(sources, file);
    if (path.startsWith('..')) throw new Error(`the web closure reaches ${file}, outside ${sources}`);
    if (files.has(path)) return;
    files.add(path);
    if (!/\.tsx?$/.test(file)) return;
    for (const { text } of specifiersOf(readFileSync(file, 'utf8'), file)) {
      if (text.startsWith('.') || text.startsWith(WEB_ALIAS)) visit(fileOf(text, file, sources));
      else if (text.startsWith('@/')) throw new Error(`${path} imports ${text}, which no native tree holds`);
      else packages.add(packageOf(text));
    }
  };
  for (const entry of entries) visit(join(sources, entry));
  return {
    files: [...files].map((file) => file.split(sep).join('/')).sort(),
    packages: [...packages].sort(),
  };
}

/**
 * `source` with each import of the web registry's alias, `@/registry/bases/base-ui/<rest>`, rewritten to
 * `@/components/editor/web/<rest>`, where the emitted closure sits. A string that is not an import is left
 * as it is.
 * @param file - the source's path, whose extension says whether it holds JSX
 */
export function rewriteWebImports(source: string, file: string): string {
  let rewritten = source;
  for (const { text, start, end } of specifiersOf(source, file).reverse()) {
    if (!text.startsWith(WEB_ALIAS)) continue;
    rewritten = `${rewritten.slice(0, start)}@/${WEB_ROOT}/${text.slice(WEB_ALIAS.length)}${rewritten.slice(end)}`;
  }
  return rewritten;
}
