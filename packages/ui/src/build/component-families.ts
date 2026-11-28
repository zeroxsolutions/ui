import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

import ts from 'typescript';

type Rule = 'name-off-root' | 'inline-export' | 'arrow-component' | 'no-data-slot' | 'class-const' | 'export-blocks';

export type Finding = { rule: Rule; file: string; name: string };

/** Classes a string constant draws a component's look with, as a recipe would. */
const LOOK = /\b(flex|grid|px-|py-|p-\d|m[xy]?-\d|text-(xs|sm|base|lg)|rounded|border|bg-|gap-|w-|h-)/;

/** `block-layout-frame.tsx` is the family `BlockLayoutFrame`. */
function rootOf(file: string): string {
  return basename(file)
    .replace(/\..*$/, '')
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

function drawsMarkup(node: ts.Node): boolean {
  if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) return true;
  return ts.forEachChild(node, drawsMarkup) ?? false;
}

function isComponentValue(init: ts.Expression): boolean {
  return (
    ts.isArrowFunction(init) ||
    ts.isFunctionExpression(init) ||
    (ts.isCallExpression(init) && /forwardRef|memo/.test(init.expression.getText()))
  );
}

/**
 * Where each file departs from the house rules for a family: one file named for its root, every component
 * `<Root>` or `<Root><Slot>`, a plain function each, drawing its `data-slot`, one `export { }` at the foot, and
 * no class string in a constant. A web example is a demo, not a family, and owes no `data-slot`.
 */
export function familyFindings(files: string[]): Finding[] {
  return files.flatMap((file) => {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const root = rootOf(file);
    const found: Finding[] = [];
    const components: { node: ts.Node; name: string }[] = [];
    let exportBlocks = 0;
    for (const statement of source.statements) {
      const exported =
        ts.canHaveModifiers(statement) &&
        ts.getModifiers(statement)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
      if (ts.isExportDeclaration(statement) && !statement.moduleSpecifier && !statement.isTypeOnly) exportBlocks++;
      if (
        ts.isFunctionDeclaration(statement) &&
        statement.name &&
        /^[A-Z]/.test(statement.name.text) &&
        drawsMarkup(statement)
      ) {
        components.push({ node: statement, name: statement.name.text });
        if (exported)
          found.push({
            rule: 'inline-export',
            file,
            name: statement.name.text,
          });
      }
      if (!ts.isVariableStatement(statement)) continue;
      for (const declaration of statement.declarationList.declarations) {
        const name = declaration.name.getText();
        const init = declaration.initializer;
        if (!init) continue;
        if (/^[A-Z]/.test(name) && isComponentValue(init) && drawsMarkup(init)) {
          found.push({ rule: 'arrow-component', file, name });
          components.push({ node: declaration, name });
        }
        if (
          (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) &&
          LOOK.test(init.text) &&
          init.text.split(' ').length >= 2
        )
          found.push({ rule: 'class-const', file, name });
      }
    }
    const isExample = file.includes('/examples/');
    for (const { node, name } of components) {
      if (!name.startsWith(root)) found.push({ rule: 'name-off-root', file, name });
      if (!isExample && !node.getText().includes('data-slot')) found.push({ rule: 'no-data-slot', file, name });
    }
    if (exportBlocks > 1) found.push({ rule: 'export-blocks', file, name: root });
    return found;
  });
}
