import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import ts from 'typescript';

import { cn } from '@/registry/bases/base-ui/lib/utils';

import { drawnBy, looksOutsideSlots, type Drawn } from './looks';
import { STYLES, styleMapOf } from './style-source';

const ROOT = resolve(import.meta.dirname, '../..');
const BASE = join(ROOT, 'registry/bases/base-ui');
const UI = join(BASE, 'ui');

/**
 * The folders whose sources compose the design system's components: the registry's composed items and demos,
 * and the docs site that renders them. `ui/` itself is left out: its files are the components, and a class one
 * of them hands another is that component's own recipe.
 */
const COMPOSERS = [
  ...['components', 'editor', 'examples', 'hooks'].map((folder) => join(BASE, folder)),
  join(ROOT, 'src/site'),
];

/**
 * The classes kept on purpose, each `<path under base-ui>: <element> <class>`, with why the style does not decide
 * what it sets there.
 */
const KEPT: Record<string, string> = {
  // The emoji list is virtualised: each row's height is set by the list's scroll offsets, so the group label
  // centres itself in that height in place of the style's vertical padding, keeping its inset, size and case.
  'components/data-entry/emoji-picker.tsx: <div cn-combobox-label> py-0':
    "a virtualised row's height, fixed by the list's scroll offsets",
  // The insert button rides the drag handle in the editor's gutter, placed by script at a pixel offset from it,
  // so it keeps the size that offset was measured for whatever size the style draws a button at.
  'editor/document/react/document-editor.tsx: <Button> size-6': 'the gutter geometry placed by script around it',
};

/** Each `.ts` and `.tsx` source under `directory`; a spec is none. */
function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.(spec|test|d)\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** The utility a class draws, with its variants, its important mark and its negative sign dropped. */
function utility(name: string): string {
  let depth = 0;
  let start = 0;
  for (let index = 0; index < name.length; index++) {
    if (name[index] === '[') depth++;
    else if (name[index] === ']') depth--;
    else if (name[index] === ':' && depth === 0) start = index + 1;
  }
  return name.slice(start).replace(/^!|!$/g, '').replace(/^-/, '');
}

const SIZES = '(?:xs|sm|base|lg|[2-9]?xl|\\[(?:length:[^\\]]+|[0-9.]+(?:px|rem|em))\\])';
const WEIGHTS = '(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)';
/** Text utilities that align, wrap or clip, which place the text rather than set it. */
const TEXT_LAYOUT = '(?:left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)';

/** Each property a style decides for its components, and the utilities that set it. */
const STYLE_DECIDED: [property: string, utility: RegExp][] = [
  ['padding', /^p[xytrblse]?-/],
  ['gap', /^gap(-[xy])?-/],
  ['radius', /^rounded(-|$)/],
  ['text size', new RegExp(`^text-${SIZES}(/|$)`)],
  ['font weight', new RegExp(`^font-${WEIGHTS}$`)],
  ['tracking', /^tracking-/],
  ['height', /^(h|size)-([0-9.]+|px|\[[^\]]+\])$/],
  ['border', /^border(-|$)/],
  ['ring', /^ring(-|$)/],
  ['shadow', /^shadow(-|$)/],
  ['background', /^bg-/],
  ['text colour', new RegExp(`^text-(?!${SIZES}(/|$)|${TEXT_LAYOUT}$)`)],
];

/** The property a style decides that `name` sets, if any. */
function decided(name: string): string | undefined {
  const drawn = utility(name);
  return STYLE_DECIDED.find(([, pattern]) => pattern.test(drawn))?.[0];
}

/**
 * The properties the style decides only for a component whose slot, or one of its variants or sizes, draws them
 * in some style. A height on a component no style sizes, a card or a skeleton, is the area the caller gives it,
 * and a gap on one no style spaces is the caller's arrangement of what it put inside.
 */
const WHERE_DRAWN = new Set(['height', 'gap']);

/** The class strings an expression can produce: literals, templates, and the arguments of a class merge. */
function classStrings(node: ts.Node): string[] {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
  if (ts.isTemplateExpression(node))
    return [
      node.head.text,
      ...node.templateSpans.flatMap((span) => [span.literal.text, ...classStrings(span.expression)]),
    ];
  if (ts.isJsxExpression(node)) return node.expression ? classStrings(node.expression) : [];
  if (ts.isParenthesizedExpression(node)) return classStrings(node.expression);
  if (ts.isConditionalExpression(node)) return [...classStrings(node.whenTrue), ...classStrings(node.whenFalse)];
  if (ts.isBinaryExpression(node))
    return node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
      ? classStrings(node.right)
      : [...classStrings(node.left), ...classStrings(node.right)];
  if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(classStrings);
  if (isClassMerge(node)) return node.arguments.flatMap(classStrings);
  return [];
}

function isClassMerge(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && /^(cn|clsx|cx)$/.test(node.expression.text);
}

/** The slot a component or a recipe draws with, as `ItemMedia` draws `cn-item-media`. */
function slotOf(component: string): string {
  const words = component
    .replace(/Variants$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2');
  return `cn-${words.toLowerCase()}`;
}

/** The classes each slot draws in each of the eight styles. */
const SLOT_CLASSES: Map<string, string[]> = (() => {
  const classes = new Map<string, string[]>();
  for (const style of STYLES)
    for (const [slot, drawn] of Object.entries(styleMapOf(ROOT, style)))
      classes.set(slot, [...(classes.get(slot) ?? []), ...drawn.split(/\s+/).filter(Boolean)]);
  return classes;
})();

/** `slot` with the variants and sizes a recipe draws beside it, as `cn-button` with `cn-button-size-sm`. */
function family(slot: string): string[] {
  return [...SLOT_CLASSES.keys()].filter(
    (candidate) =>
      candidate === slot || candidate.startsWith(`${slot}-variant-`) || candidate.startsWith(`${slot}-size-`),
  );
}

/**
 * Whether some style draws `component` at all. One no style draws, such as an aspect ratio or a scroll area's
 * root, is a frame the caller draws, as upstream's own examples draw it.
 */
function styled(component: string): boolean {
  return family(slotOf(component)).length > 0;
}

/** Whether some style draws `property` on `component`'s slot, or on one of its variants or sizes. */
function draws(component: string, property: string): boolean {
  return family(slotOf(component)).some((slot) =>
    (SLOT_CLASSES.get(slot) ?? []).some((name) => decided(name) === property),
  );
}

/**
 * Whether `name` sets what `slot` draws in some style, as the class merge reads two utilities: the one written
 * last removes the other. Variants are dropped from both, since a class under a state still overrides the slot
 * in that state.
 */
function overridesSlot(slot: string, name: string): boolean {
  const ours = utility(name);
  return (SLOT_CLASSES.get(slot) ?? []).some((drawn) => {
    const theirs = utility(drawn);
    return (
      theirs !== ours &&
      targetsChildren(drawn) === targetsChildren(name) &&
      !cn(theirs, ours).split(' ').includes(theirs)
    );
  });
}

/** Whether a class draws on the element's children, as `[&_svg]:size-4` or `*:gap-1` does, not on the element. */
function targetsChildren(name: string): boolean {
  return /(^|:)(\*{1,2}|\[&[ _>+~])/.test(name.slice(0, name.length - utility(name).length));
}

/** The source file `specifier` names from `path`, if it is one of the registry's. */
function moduleFile(specifier: string, path: string): string | undefined {
  const target = specifier.startsWith('@/registry/')
    ? join(ROOT, specifier.slice(2))
    : specifier.startsWith('@zeroxsolutions/ui/registry/')
      ? join(ROOT, specifier.slice('@zeroxsolutions/ui/'.length))
      : specifier.startsWith('@zeroxsolutions/ui/site/')
        ? join(ROOT, 'src', specifier.slice('@zeroxsolutions/ui/'.length))
        : specifier.startsWith('.')
          ? resolve(dirname(path), specifier)
          : undefined;
  if (target === undefined) return undefined;
  return [target, `${target}.tsx`, `${target}.ts`, join(target, 'index.tsx'), join(target, 'index.ts')].find(
    (candidate) => /\.tsx?$/.test(candidate) && existsSync(candidate),
  );
}

const parsed = new Map<string, ts.SourceFile>();

function parse(path: string): ts.SourceFile {
  let file = parsed.get(path);
  if (!file) {
    file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    parsed.set(path, file);
  }
  return file;
}

/** What a name `file` imports is: a design-system component, or a registry module's export, by its file. */
type Imported = { kind: 'ui'; name: string } | { kind: 'module'; path: string; name: string };

function imports(file: ts.SourceFile): Map<string, Imported> {
  const names = new Map<string, Imported>();
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const target = moduleFile(statement.moduleSpecifier.text, file.fileName);
    const bindings = statement.importClause?.namedBindings;
    if (!target || !bindings || !ts.isNamedImports(bindings)) continue;
    for (const element of bindings.elements) {
      const name = (element.propertyName ?? element.name).text;
      names.set(
        element.name.text,
        dirname(target) === UI ? { kind: 'ui', name } : { kind: 'module', path: target, name },
      );
    }
  }
  return names;
}

/** The function `name` declares in `path`, following a re-export to the module that declares it. */
function declaration(path: string, name: string, seen = new Set<string>()): [ts.SourceFile, ts.Node] | undefined {
  if (seen.has(`${path}#${name}`)) return undefined;
  seen.add(`${path}#${name}`);
  const file = parse(path);
  for (const statement of file.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === name) return [file, statement];
    if (ts.isVariableStatement(statement))
      for (const variable of statement.declarationList.declarations)
        if (ts.isIdentifier(variable.name) && variable.name.text === name && variable.initializer)
          return [file, variable.initializer];
  }
  for (const statement of file.statements) {
    if (!ts.isExportDeclaration(statement) || !statement.moduleSpecifier) continue;
    if (!ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const exported =
      statement.exportClause && ts.isNamedExports(statement.exportClause)
        ? statement.exportClause.elements.find((element) => element.name.text === name)
        : undefined;
    if (statement.exportClause && !exported) continue;
    const target = moduleFile(statement.moduleSpecifier.text, path);
    const found = target && declaration(target, (exported?.propertyName ?? exported?.name)?.text ?? name, seen);
    if (found) return found;
  }
  return undefined;
}

/**
 * Whether `name`, passed to the design-system component `component` that no style draws, takes the place of a class
 * the component's own recipe writes, as `size-5` deletes a spinner's `size-4`.
 */
function recipeOverridden(component: string, name: string): boolean {
  const source = readdirSync(UI)
    .map((entry) => join(UI, entry))
    .find((path) => declaration(path, component) !== undefined);
  const found = source && declaration(source, component);
  if (!found) return false;
  const recipe: string[] = [];
  const visit = (node: ts.Node): void => {
    if (isClassMerge(node))
      recipe.push(...node.arguments.flatMap(classStrings).flatMap((text) => text.split(/\s+/).filter(Boolean)));
    ts.forEachChild(node, visit);
  };
  visit(found[1]);
  const ours = utility(name);
  return recipe.some((drawn) => {
    const theirs = utility(drawn);
    return (
      theirs !== ours &&
      targetsChildren(drawn) === targetsChildren(name) &&
      !cn(theirs, ours).split(' ').includes(theirs)
    );
  });
}

/** Whether `node` hands on the caller's `className`, as `className` itself or merged by `cn()`. */
function handsOnClassName(node: ts.Expression): boolean {
  if (ts.isIdentifier(node)) return node.text === 'className';
  return (
    isClassMerge(node) && node.arguments.some((argument) => ts.isIdentifier(argument) && argument.text === 'className')
  );
}

const forwarded = new Map<string, string[]>();

/**
 * The slots a composed component draws the caller's `className` beside: the `cn-` slots merged with it, and the
 * slot of each design-system component, or of each composed one, it hands the class on to.
 */
function slotsOf(path: string, name: string, depth = 0): string[] {
  const key = `${path}#${name}`;
  const known = forwarded.get(key);
  if (known) return known;
  forwarded.set(key, []);
  const found = declaration(path, name);
  if (!found || depth > 4) return [];
  const [file, node] = found;
  const imported = imports(file);
  const slots = new Set<string>();
  const visit = (child: ts.Node): void => {
    if (isClassMerge(child) && handsOnClassName(child))
      for (const text of child.arguments.flatMap(classStrings))
        for (const token of text.split(/\s+/)) if (token.startsWith('cn-')) slots.add(token);
    if ((ts.isJsxOpeningElement(child) || ts.isJsxSelfClosingElement(child)) && ts.isIdentifier(child.tagName)) {
      const attribute = child.attributes.properties.find(
        (property): property is ts.JsxAttribute =>
          ts.isJsxAttribute(property) && property.name.getText() === 'className',
      );
      const value = attribute?.initializer;
      if (value && ts.isJsxExpression(value) && value.expression && handsOnClassName(value.expression)) {
        const target = imported.get(child.tagName.text);
        if (target?.kind === 'ui') for (const slot of family(slotOf(target.name))) slots.add(slot);
        if (target?.kind === 'module') for (const slot of slotsOf(target.path, target.name, depth + 1)) slots.add(slot);
        if (!target) for (const slot of slotsOf(file.fileName, child.tagName.text, depth + 1)) slots.add(slot);
      }
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  forwarded.set(key, [...slots]);
  return [...slots];
}

/** The calls a class expression makes to a design-system recipe, such as `buttonVariants(...)`. */
function recipeCalls(node: ts.Node, imported: Map<string, Imported>): string[] {
  const called: string[] = [];
  const visit = (child: ts.Node): void => {
    if (ts.isCallExpression(child) && ts.isIdentifier(child.expression)) {
      const target = imported.get(child.expression.text);
      if (target?.kind === 'ui' && /Variants$/.test(target.name)) called.push(target.name);
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  return called;
}

/**
 * Each class a source writes that sets what the style decides: any such class on a design-system component or
 * on an element drawn with a design-system recipe, and a class that overrides what a `cn-` slot draws in some
 * style, written beside the slot or passed to a composed component that draws the slot.
 */
function overrides(path: string): string[] {
  const file = parse(path);
  const imported = imports(file);
  const found: string[] = [];
  const report = (element: string, name: string, property: string) =>
    found.push(`${relative(BASE, path)}: <${element}> ${name} (${property})`);
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const element = node.tagName.getText();
      const target = imported.get(element);
      for (const attribute of node.attributes.properties) {
        if (!ts.isJsxAttribute(attribute) || attribute.name.getText() !== 'className' || !attribute.initializer)
          continue;
        const names = classStrings(attribute.initializer).flatMap((text) => text.split(/\s+/).filter(Boolean));
        const component = target?.kind === 'ui' ? target.name : recipeCalls(attribute.initializer, imported)[0];
        const slots = [
          ...names.filter((name) => name.startsWith('cn-')),
          ...(target?.kind === 'module' ? slotsOf(target.path, target.name) : []),
          ...(!target && /^[A-Z]/.test(element) ? slotsOf(path, element) : []),
        ];
        for (const name of names) {
          const property = decided(name);
          if (!property) continue;
          if (component) {
            if (styled(component) && (!WHERE_DRAWN.has(property) || draws(component, property)))
              report(component, name, property);
            else if (!styled(component) && target?.kind === 'ui' && recipeOverridden(target.name, name))
              report(component, name, property);
          } else {
            const slot = slots.find((candidate) => overridesSlot(candidate, name));
            if (slot) report(`${element} ${slot}`, name, property);
          }
        }
      }
    }
    // A class handed through a field named `<part>ClassName` lands on a part the item composes, past the
    // style's slot for it, and no element here shows which part; any style-decided class there is an override.
    if (ts.isPropertyAssignment(node) && /.ClassName$/.test(node.name.getText())) {
      for (const name of classStrings(node.initializer).flatMap((text) => text.split(/\s+/).filter(Boolean))) {
        const property = decided(name);
        if (property) report(node.name.getText(), name, property);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/** The docs packages and the apps, which render the design system's components as the registry's items do. */
const DOCS_AND_APPS = [
  ...['ui-docs-web', 'native-ui-docs-web', 'editor-docs-web'].map((name) => resolve(ROOT, '..', name, 'src')),
  ...readdirSync(resolve(ROOT, '../../apps'))
    .filter((name) => !name.endsWith('-e2e') && !name.startsWith('native-preview'))
    .map((name) => resolve(ROOT, '../../apps', name, 'src'))
    .filter((path) => existsSync(path)),
];

describe("a design-system component's classes", () => {
  const found = [...COMPOSERS, ...DOCS_AND_APPS].flatMap(sources).flatMap(overrides);

  it('set nothing its style decides where a composed item renders it', () => {
    expect(found.filter((entry) => !(entry.replace(/ \([^)]+\)$/, '') in KEPT))).toEqual([]);
  });

  it('keep only classes a composed item still writes', () => {
    const written = new Set(found.map((entry) => entry.replace(/ \([^)]+\)$/, '')));
    expect(Object.keys(KEPT).filter((entry) => !written.has(entry))).toEqual([]);
  });
});

const WORKSPACE = resolve(ROOT, '../..');

/**
 * Every web source that draws markup outside `ui/`: the registry's composed items, editor, demos and icons, this
 * package's own sources and docs site, the icon and emoji packages, the docs packages, and each app's own sources.
 */
const MARKUP = [
  ...['components', 'editor', 'examples', 'hooks', 'icons', 'lib'].map((folder) => join(BASE, folder)),
  join(ROOT, 'src'),
  ...['fluent-emoji', 'icons', 'ui-docs-web', 'native-ui-docs-web', 'editor-docs-web'].map((name) =>
    join(WORKSPACE, 'packages', name, 'src'),
  ),
  ...readdirSync(join(WORKSPACE, 'apps'))
    .filter((name) => !name.endsWith('-e2e') && !name.startsWith('native-preview'))
    .map((name) => join(WORKSPACE, 'apps', name, 'src'))
    .filter((path) => existsSync(path)),
];

/**
 * The elements kept drawing a surface of their own, each `<path from the workspace>: <element>`, with why no style
 * draws it.
 */
const KEPT_SURFACES: Record<string, string> = {};

/** What a style draws on a control, a chip or a panel: each property a raw element must take from a slot. */
const SURFACE = new Set([
  'padding',
  'gap',
  'radius',
  'text size',
  'font weight',
  'tracking',
  'height',
  'border',
  'ring',
  'shadow',
  'background',
]);

/**
 * Whether a class makes its element a surface or a control: a radius, a ring, a shadow or a whole border, the
 * shape a style varies. A class that clears one and a circle draw nothing a style varies, and neither do a fill
 * or a rule along one side alone: a swatch, a dot or a divider is the theme's colour, the same in every style.
 */
function shapesSurface(name: string): boolean {
  const drawn = utility(name);
  if (/-(0|none|full)$/.test(drawn)) return false;
  const property = decided(name);
  if (property === 'border') return /^border(-[0-9]+)?$/.test(drawn);
  return property === 'radius' || property === 'ring' || property === 'shadow';
}

/**
 * Whether a class fills its element, which makes a panel of it once the element is also padded. A page's own
 * background, a clear fill and a gradient's direction fill nothing a style varies.
 */
function fills(name: string): boolean {
  return decided(name) === 'background' && !/^bg-(background$|transparent$|linear-|radial-|conic-)/.test(utility(name));
}

/** Whether classes draw a surface: a shape a style varies, or a fill padded as a panel. */
function drawsSurface(names: string[]): boolean {
  return names.some(shapesSurface) || (names.some(fills) && names.some((name) => decided(name) === 'padding'));
}

/**
 * Each element a source draws a surface on with classes of its own, past any slot and any design-system
 * component, with each class it sets there that a style decides: a surface no style reaches, so it looks the
 * same in every style.
 */
function unslotted(path: string): string[] {
  const file = parse(path);
  const imported = imports(file);
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const element = node.tagName.getText();
      const target = imported.get(element);
      for (const attribute of node.attributes.properties) {
        if (!ts.isJsxAttribute(attribute) || attribute.name.getText() !== 'className' || !attribute.initializer)
          continue;
        if (target?.kind === 'ui' || recipeCalls(attribute.initializer, imported).length > 0) continue;
        const names = classStrings(attribute.initializer).flatMap((text) => text.split(/\s+/).filter(Boolean));
        if (names.some((name) => name.startsWith('cn-')) || !drawsSurface(names)) continue;
        if (target?.kind === 'module' && slotsOf(target.path, target.name).length > 0) continue;
        if (!target && /^[A-Z]/.test(element) && slotsOf(path, element).length > 0) continue;
        const classes = names.filter((name) => SURFACE.has(decided(name) ?? ''));
        found.push(`${relative(WORKSPACE, path)}: <${element}> ${classes.join(' ')}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

describe('a surface drawn outside a design-system component', () => {
  const found = MARKUP.flatMap(sources).flatMap(unslotted);
  const element = (entry: string) => entry.slice(0, entry.indexOf('> ') + 1);

  it('takes what its style decides from a slot, so it follows the style in use', () => {
    expect(found.filter((entry) => !(element(entry) in KEPT_SURFACES))).toEqual([]);
  });

  it('keeps only surfaces a source still draws', () => {
    const drawn = new Set(found.map(element));
    expect(Object.keys(KEPT_SURFACES).filter((entry) => !drawn.has(entry))).toEqual([]);
  });
});

/**
 * The families whose looks are all in slots, by path under base-ui. A part that draws its looks from a primitive or
 * the theme's colours has no slot.
 */
const SLOTTED_FAMILIES = [
  'components/data-display/chat-message.tsx',
  'components/data-display/detail-card.tsx',
  'components/data-display/file-tree.tsx',
  'components/data-display/markdown-view.tsx',
  'components/data-display/pressable-card.tsx',
  'components/data-display/tree-item.tsx',
  'components/data-entry/width-handle.tsx',
  'components/feedback/password-strength-card.tsx',
  'components/feedback/status-indicator.tsx',
  'components/feedback/unsaved-changes-toolbar.tsx',
  'components/feedback/unsaved-indicator.tsx',
  'components/general/collapsible-card.tsx',
  'components/general/icon-label.tsx',
  'components/general/icon-media.tsx',
  'components/layout/article.tsx',
  'components/layout/centered-footer.tsx',
  'components/layout/device-preview.tsx',
  'components/layout/floating-toolbar.tsx',
  'components/layout/panel-header.tsx',
  'components/layout/split-header.tsx',
  'components/navigation/icon-pager.tsx',
  'components/navigation/link-tabs.tsx',
  'components/navigation/marker-table-of-contents.tsx',
  'components/navigation/tab-bar.tsx',
  'components/navigation/text-pager.tsx',
  'editor/document/features/columns/column.tsx',
  'editor/document/features/embed/embed.tsx',
  'editor/document/features/media/media.tsx',
  'editor/profiles/email/email-block-items.tsx',
  'editor/profiles/email/nodes/email-html-view.tsx',
  'editor/profiles/email/nodes/email-unknown-view.tsx',
];

/** The slots that hold every look of the element they are on, in files whose other elements hold some themselves. */
const SLOTTED_ELEMENTS = [
  'cn-avatar-picker-color',
  'cn-avatar-picker-color-group',
  'cn-editor-bookmark',
  'cn-editor-bookmark-content',
  'cn-editor-bookmark-detail',
  'cn-editor-bookmark-media',
  'cn-editor-bookmark-title',
  'cn-editor-card',
  'cn-editor-card-body',
  'cn-editor-card-status',
  'cn-editor-card-text',
  'cn-editor-card-title',
  'cn-editor-diagram-canvas',
  'cn-editor-drop-zone',
  'cn-editor-file',
  'cn-editor-file-name',
  'cn-editor-file-size',
  'cn-editor-formula',
  'cn-editor-hero-body',
  'cn-editor-hero-title',
  'cn-editor-image',
  'cn-editor-image-caption',
  'cn-editor-image-empty',
  'cn-editor-media',
  'cn-editor-media-trigger',
  'cn-editor-placeholder',
  'cn-editor-placeholder-flush',
  'cn-editor-placeholder-trigger',
  'cn-editor-toolbar-surface',
];

/**
 * The looks kept on an element of those, by why the style does not decide them, each `<path under base-ui>: <element>
 * <class>`, as often as the file writes it.
 */
const KEPT_LOOKS: Record<string, string[]> = {
  'the colour the host gives the speaker': [
    'components/data-display/chat-message.tsx: <span> bg-(--chat-message-accent,var(--color-primary))',
  ],
  "the tone the host gives the card, in the theme's colour of it": [
    'components/data-display/detail-card.tsx: <cva> bg-chart-1',
    'components/data-display/detail-card.tsx: <cva> bg-chart-2',
    'components/data-display/detail-card.tsx: <cva> bg-chart-3',
    'components/data-display/detail-card.tsx: <cva> bg-chart-4',
    'components/data-display/detail-card.tsx: <cva> bg-chart-5',
    'components/data-display/detail-card.tsx: <cva> bg-muted-foreground',
  ],
  "a row's depth, which the tree decides": [
    'components/data-display/file-tree.tsx: <ChevronRightIcon> style:marginInlineStart',
    'components/data-display/file-tree.tsx: <span> style:marginInlineStart',
    'components/data-display/tree-item.tsx: <span> ps-[calc(var(--tree-item-depth)*--spacing(3))]',
  ],
  "the theme's colour for what the part is, the same in every style": [
    'components/data-display/file-tree.tsx: <ChevronRightIcon> text-primary',
    'components/data-display/markdown-view.tsx: <div> [&_a]:text-primary',
    'components/data-display/markdown-view.tsx: <div> [&_blockquote]:text-muted-foreground',
    'components/data-display/markdown-view.tsx: <div> text-foreground',
    'components/data-display/pressable-card.tsx: <span> text-muted-foreground',
    'components/feedback/password-strength-card.tsx: <li> data-met:text-foreground',
    'components/feedback/password-strength-card.tsx: <li> text-muted-foreground',
    'components/feedback/unsaved-changes-toolbar.tsx: <div> text-popover-foreground',
    'components/feedback/unsaved-changes-toolbar.tsx: <p> group-data-[state=attention]/unsaved-changes-toolbar:text-destructive',
    'components/feedback/unsaved-changes-toolbar.tsx: <p> group-data-[state=error]/unsaved-changes-toolbar:text-destructive',
    'components/general/collapsible-card.tsx: <cva> text-card-foreground',
    'components/general/collapsible-card.tsx: <div> text-muted-foreground',
    'components/general/icon-label.tsx: <label> text-muted-foreground',
    'components/layout/article.tsx: <p> text-muted-foreground',
    'components/layout/centered-footer.tsx: <div> text-muted-foreground',
    'components/navigation/marker-table-of-contents.tsx: <a> data-active:text-foreground',
    'components/navigation/marker-table-of-contents.tsx: <a> hover:text-foreground',
    'components/navigation/marker-table-of-contents.tsx: <a> text-muted-foreground',
    'components/navigation/marker-table-of-contents.tsx: <p> text-muted-foreground',
    'components/navigation/tab-bar.tsx: <className> data-active:text-primary',
    'components/navigation/tab-bar.tsx: <className> text-muted-foreground',
    'components/navigation/tab-bar.tsx: <cva> text-foreground',
    'editor/document/features/bookmark/bookmark.tsx: <span> text-muted-foreground',
    'editor/document/features/bookmark/bookmark.tsx: <span> text-muted-foreground',
    'editor/document/features/card/card.tsx: <div> text-muted-foreground',
    'editor/document/features/file/file.tsx: <span> text-muted-foreground',
    'editor/document/features/image/image.tsx: <figcaption> text-muted-foreground',
    'editor/document/features/media/media.tsx: <figcaption> text-muted-foreground',
    'editor/document/features/media/media.tsx: <span> text-muted-foreground',
    'editor/profiles/email/email-block-items.tsx: <span> text-muted-foreground',
    'editor/profiles/email/nodes/email-html-view.tsx: <span> text-muted-foreground',
  ],
  "the room of a folder's chevron, which is as wide in every style": [
    'components/data-display/file-tree.tsx: <span> w-4',
  ],
  'the colour the button picks, and the one that reads on it': [
    'components/data-entry/avatar-picker.tsx: <button> style:backgroundColor',
    'components/data-entry/avatar-picker.tsx: <button> style:color',
  ],
  'the room a pointer presses, which nothing draws': ['components/data-entry/width-handle.tsx: <div> after:w-1'],
  "what the status is, in the theme's colour of it": [
    'components/feedback/status-indicator.tsx: <span> data-[tone=busy]:bg-destructive',
    'components/feedback/status-indicator.tsx: <span> data-[tone=idle]:bg-warning',
    'components/feedback/status-indicator.tsx: <span> data-[tone=online]:bg-success',
  ],
  "a disabled Button's own, which it draws only where it is not focusable": [
    'components/feedback/unsaved-changes-toolbar.tsx: <Button> data-disabled:opacity-50',
    'components/feedback/unsaved-changes-toolbar.tsx: <Button> data-disabled:opacity-50',
  ],
  'how much of the code is shown before it scrolls': [
    'components/layout/device-preview.tsx: <div> **:data-[slot=code-card-viewport]:max-h-96',
  ],
  "a device's width": [
    'components/layout/device-preview.tsx: <div> data-[device=mobile]:w-93.75',
    'components/layout/device-preview.tsx: <div> data-[device=tablet]:w-192',
  ],
  'where the badge sits on its icon, which is as large in every style': [
    'components/navigation/tab-bar.tsx: <Badge> -top-1',
    'components/navigation/tab-bar.tsx: <Badge> ml-1',
  ],
  "a document's rhythm between its blocks, and between a block and its caption, as prose's margins are": [
    'editor/document/features/bookmark/bookmark.tsx: <a> my-4',
    'editor/document/features/card/card.tsx: <UploadStatus> mt-2',
    'editor/document/features/card/card.tsx: <div> my-4',
    'editor/document/features/card/card.tsx: <div> my-4',
    'editor/document/features/embed/embed.tsx: <div> my-4',
    'editor/document/features/embed/embed.tsx: <div> my-4',
    'editor/document/features/file/file.tsx: <a> my-2',
    'editor/document/features/image/image.tsx: <figcaption> mt-1',
    'editor/document/features/math/math.tsx: <div> my-4',
    'editor/document/features/media/media.tsx: <div> my-2',
    'editor/document/features/media/media.tsx: <figcaption> mt-2',
    'editor/document/features/media/media.tsx: <figcaption> mt-2',
    'editor/document/features/media/media.tsx: <figure> my-4',
    'editor/document/features/media/media.tsx: <figure> my-4',
    'editor/profiles/email/nodes/email-html-view.tsx: <span> mb-1',
    'editor/profiles/email/nodes/email-unknown-view.tsx: <div> mb-4',
  ],
  "how much of the link's line its image takes, whatever the line's width": [
    'editor/document/features/bookmark/bookmark.tsx: <span> max-w-60',
  ],
  'the room the progress of an upload takes over the image': [
    'editor/document/features/image/image.tsx: <img> data-dimmed:min-w-48',
  ],
  "what a video is framed in where its shape is not the box's": [
    'editor/document/features/media/media.tsx: <video> bg-black',
  ],
  "the popover's, which its fields fill": ['editor/profiles/email/email-block-items.tsx: <PopoverContent> w-80'],
  "a link's underline, as far from its words in every style": [
    'editor/profiles/email/email-block-items.tsx: <span> underline-offset-4',
  ],
};

/**
 * The looks each file drew outside a slot when they were first counted, by its path under `packages/ui`: a new look,
 * in one of these files or in another, takes a slot in the eight sheets. A look that moves to a slot leaves the list.
 * Demos are not counted, as their source holds no slot in any style.
 *
 * It does not see a class from another file, a called arrow in place, `Map.get`, `classList.add` or a class built as it
 * runs, nor a look that moves to another element of the same tag in its file. A line added to the list passes, so a
 * reader of the change decides whether the look may stand.
 */
const RECORDED = JSON.parse(readFileSync(join(import.meta.dirname, 'looks-outside-slots.json'), 'utf8')) as Record<
  string,
  string[]
>;

/** `entries` without one of each that `others` holds. */
function without(entries: readonly string[], others: readonly string[]): string[] {
  const left = [...others];
  return entries.filter((entry) => {
    const at = left.indexOf(entry);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

describe('a look outside a slot', () => {
  const files = COMPOSERS.filter((folder) => folder !== join(BASE, 'examples')).flatMap(sources);
  const slotted: string[] = [];
  const written = new Map<string, string[]>();
  for (const path of files) {
    const file = relative(BASE, path);
    const text = readFileSync(path, 'utf8');
    const whole = SLOTTED_FAMILIES.includes(file);
    const held = (drawn: Drawn) => whole || drawn.names.some((name) => SLOTTED_ELEMENTS.includes(name));
    slotted.push(...looksOutsideSlots(text, held).map((look) => `${file}: ${look}`));
    const looks = looksOutsideSlots(text, (drawn) => !held(drawn));
    if (looks.length > 0) written.set(relative(ROOT, path), looks);
  }

  it('is written beside no slot that holds the looks of its element, which no style would reach', () => {
    expect(without(slotted, Object.values(KEPT_LOOKS).flat())).toEqual([]);
  });

  it('is kept there only while it is written', () => {
    expect(without(Object.values(KEPT_LOOKS).flat(), slotted)).toEqual([]);
  });

  it('is written nowhere else but where it was recorded', () => {
    const added = [...written].flatMap(([path, looks]) =>
      without(looks, RECORDED[path] ?? []).map((look) => `${path}: ${look}`),
    );
    expect(added).toEqual([]);
  });

  it('is recorded only while it is written', () => {
    const gone = Object.entries(RECORDED).flatMap(([path, looks]) =>
      without(looks, written.get(path) ?? []).map((look) => `${path}: ${look}`),
    );
    expect(gone).toEqual([]);
  });

  it('is looked for in files, and beside slots, that are there', () => {
    expect(SLOTTED_FAMILIES.filter((path) => !existsSync(join(BASE, path)))).toEqual([]);
    const slots = new Set(files.flatMap((path) => drawnBy(readFileSync(path, 'utf8'))).flatMap(({ names }) => names));
    expect(SLOTTED_ELEMENTS.filter((slot) => !slots.has(slot))).toEqual([]);
  });
});
