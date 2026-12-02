import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

import ts from 'typescript';

type Rule =
  | 'name-off-root'
  | 'inline-export'
  | 'arrow-component'
  | 'no-data-slot'
  | 'slot-off-root'
  | 'class-const'
  | 'export-blocks';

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

/** `BlockLayoutFrame` is the slot `block-layout-frame`, and its parts' slots open with it. */
function kebabOf(root: string): string {
  return root.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/** The `data-slot` values the elements below `node` are given as written strings. */
function slotsWritten(node: ts.Node): string[] {
  const slots: string[] = [];
  const visit = (child: ts.Node): void => {
    if (
      ts.isJsxAttribute(child) &&
      child.name.getText() === 'data-slot' &&
      child.initializer &&
      ts.isStringLiteral(child.initializer)
    )
      slots.push(child.initializer.text);
    ts.forEachChild(child, visit);
  };
  visit(node);
  return slots;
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

/** A component declared below a file's top level: in a function's body, as what it returns, or in an object. */
type Nested = { node: ts.Node; name: string; arrow: boolean };

function nestedComponent(node: ts.Node): Nested | null {
  const component = (name: string | undefined, value: ts.Node, arrow: boolean): Nested | null =>
    name !== undefined && /^[A-Z]/.test(name) && drawsMarkup(value) ? { node: value, name, arrow } : null;
  if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) return component(node.name?.text, node, false);
  if (ts.isMethodDeclaration(node) && ts.isObjectLiteralExpression(node.parent))
    return component(node.name.getText(), node, false);
  if (ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) {
    const init = node.initializer;
    // A function with a name of its own is found by it.
    if (!init || !isComponentValue(init) || (ts.isFunctionExpression(init) && init.name)) return null;
    return component(node.name.getText(), init, !ts.isFunctionExpression(init));
  }
  return null;
}

/** Every component declared below `node`, outermost first. */
function nestedComponents(node: ts.Node): Nested[] {
  const found: Nested[] = [];
  ts.forEachChild(node, (child) => {
    const component = nestedComponent(child);
    if (component) found.push(component);
    found.push(...nestedComponents(child));
  });
  return found;
}

/**
 * Where each file departs from the house rules for a family: one file named for its root, every component
 * `<Root>` or `<Root><Slot>`, a plain function each, drawing its `data-slot` named `<root>` or `<root>-<part>` in kebab
 * case, one `export { }` at the foot, and no class string in a constant. A web example is a demo, not a family, and
 * owes no `data-slot`.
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
    // A wrapper's own function repeats the name of the constant that holds it, and is that one component.
    const known = new Set(components.map(({ name }) => name));
    for (const { node, name, arrow } of source.statements.flatMap(nestedComponents)) {
      if (known.has(name)) continue;
      known.add(name);
      if (arrow) found.push({ rule: 'arrow-component', file, name });
      components.push({ node, name });
    }
    const isExample = file.includes('/examples/');
    const slot = kebabOf(root);
    for (const { node, name } of components) {
      if (!name.startsWith(root)) found.push({ rule: 'name-off-root', file, name });
      if (!isExample && !node.getText().includes('data-slot')) found.push({ rule: 'no-data-slot', file, name });
      if (isExample) continue;
      for (const written of slotsWritten(node))
        if (written !== slot && !written.startsWith(`${slot}-`))
          found.push({ rule: 'slot-off-root', file, name: `${name} ${written}` });
    }
    if (exportBlocks > 1) found.push({ rule: 'export-blocks', file, name: root });
    return found;
  });
}
