import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { cn } from '../registry/lib/utils';
import { drawnBy, looksOutsideSlots } from './looks';
import { parseSlotMap } from './slot-map';
import { styleSheetIds } from './style-sheet';
import { translateClasses } from './translate';

const PROJECT = join(__dirname, '../..');
const SRC = join(PROJECT, 'src');
const REGISTRY = join(SRC, 'registry');
const UI = join(REGISTRY, 'ui');

const STYLES = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'] as const;

/**
 * The folders whose sources compose the design system's components, and the preview app that draws them.
 * `ui/` itself is left out: its files are the components, and a class one of them hands another is that
 * component's own recipe.
 */
const COMPOSERS = [join(REGISTRY, 'components'), join(SRC, 'examples'), join(PROJECT, '../../apps/native-preview/src')];

/** The `registry:ui` names upstream's registry lists, as the snapshot last saved them. */
const UPSTREAM_ITEMS = new Set(
  JSON.parse(
    readFileSync(require.resolve('@zeroxsolutions/shadcn-upstream/snapshot/registry-ui-items.json'), 'utf8'),
  ) as string[],
);

/**
 * Whether a source is the demo of one of upstream's own items. Each ports upstream's published demo as upstream
 * writes it, classes and all, so the native docs draw what the web docs, which render upstream's demo, draw.
 */
function portsUpstreamDemo(path: string): boolean {
  const match = /^examples\/(.+)-demo\.tsx$/.exec(relative(SRC, path));
  return match !== null && UPSTREAM_ITEMS.has(match[1]);
}

/**
 * The primitives a caller sets text and icons with. Neither draws a slot of its own, so the size and colour
 * a caller gives one are the caller's, except inside a component whose style sets them, which the check
 * below reads from the element around it.
 */
const PRIMITIVES = new Set(['Text', 'Icon']);

/**
 * The classes kept on purpose, each `<path under src/>: <element> <class>`, with why the style does not decide
 * what it sets there.
 */
const KEPT: Record<string, string> = {
  // The emoji list is virtualised: each row's height is set by the list's item layout, so the group label
  // centres itself in that height in place of the style's vertical padding, keeping its inset, size and case.
  'registry/components/data-entry/emoji-picker.tsx: <View cn-combobox-label> py-0':
    "a virtualised row's height, fixed by the list's item layout",
  // Nine category tabs share a phone's width; a toggle's own padding and minimum width would push them past it.
  'registry/components/data-entry/emoji-picker.tsx: <ToggleGroupItem> px-0': "nine tabs sharing a phone's width",
  // No native part draws a keyboard focus ring on a pressable tile, and a demo writes no slot, as its source is
  // copied to the preview unchanged in every style.
  'examples/icon-gallery-grid.tsx: <Item> ring-ring': "an icon tile's keyboard focus ring",
  'examples/icon-gallery-grid.tsx: <Item> ring-2': "an icon tile's keyboard focus ring",
};

/** Each `.tsx` source under `directory`; a spec is none. */
function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.spec.tsx') ? [path] : [];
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
  ['font weight', new RegExp(`^font-(${WEIGHTS}|sans-(medium|semibold|bold))$`)],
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

/** The type a caller sets on text or an icon: its size, weight, tracking and colour. */
const TYPE = new Set(['text size', 'font weight', 'tracking', 'text colour', 'height']);

/**
 * The properties the style decides only for a component whose slot, or one of its variants or sizes, draws them
 * in some style. A height on a component no style sizes is the area the caller gives it, and a gap on one no
 * style spaces is the caller's arrangement of what it put inside.
 */
const WHERE_DRAWN = new Set(['height', 'gap']);

function isClassMerge(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && /^(cn|clsx|cx)$/.test(node.expression.text);
}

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

/** The slot a component draws with, as `ItemMedia` draws `cn-item-media`. */
function slotOf(component: string): string {
  const words = component
    .replace(/Variants$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2');
  return `cn-${words.toLowerCase()}`;
}

/** The slot a token in a native class names, as `cn-card/text@size=sm` names `cn-card`. */
function slotOfToken(token: string): string {
  return token.replace(/[/@].*$/, '');
}

/** The classes each slot draws in each of the eight styles. */
const SLOT_CLASSES: Map<string, string[]> = (() => {
  const classes = new Map<string, string[]>();
  for (const style of STYLES) {
    const sheet = styleSheetIds(style)
      .map((id) => readFileSync(require.resolve(id), 'utf8'))
      .join('\n');
    for (const [slot, drawn] of parseSlotMap(sheet)) classes.set(slot, [...(classes.get(slot) ?? []), ...drawn]);
  }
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

/** Whether a class draws on the element's children, as `[&_svg]:size-4` or `*:gap-1` does, not on the element. */
function targetsChildren(name: string): boolean {
  return /(^|:)(\*{1,2}|\[&[ _>+~])/.test(name.slice(0, name.length - utility(name).length));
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

/** The source file `specifier` names from `path`, if it is one of the registry's. */
function moduleFile(specifier: string, path: string): string | undefined {
  const target = specifier.startsWith('@/components/')
    ? join(REGISTRY, specifier.slice('@/'.length).replace(/^components\/ui\//, 'ui/'))
    : specifier.startsWith('.')
      ? resolve(dirname(path), specifier)
      : undefined;
  if (target === undefined) return undefined;
  return [
    target,
    `${target}.tsx`,
    `${target}.nativewind.tsx`,
    `${target}.ts`,
    join(target, 'index.tsx'),
    join(target, 'index.ts'),
  ].find((candidate) => /\.tsx?$/.test(candidate) && existsSync(candidate));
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
    const specifier = statement.moduleSpecifier.text;
    const target = moduleFile(specifier, file.fileName);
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
        for (const token of text.split(/\s+/)) if (token.startsWith('cn-')) slots.add(slotOfToken(token));
    if ((ts.isJsxOpeningElement(child) || ts.isJsxSelfClosingElement(child)) && ts.isIdentifier(child.tagName)) {
      const attribute = child.attributes.properties.find(
        (property): property is ts.JsxAttribute =>
          ts.isJsxAttribute(property) && property.name.getText() === 'className',
      );
      const value = attribute?.initializer;
      if (value && ts.isJsxExpression(value) && value.expression && handsOnClassName(value.expression)) {
        const target = imported.get(child.tagName.text);
        if (target?.kind === 'ui' && !PRIMITIVES.has(target.name))
          for (const slot of family(slotOf(target.name))) slots.add(slot);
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

/** The design-system component the nearest element around `node` is, if it is one, as Text inside a Button. */
function enclosingComponent(node: ts.Node, imported: Map<string, Imported>): string | undefined {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (ts.isJsxElement(parent) && parent.openingElement !== node) {
      const target = imported.get(parent.openingElement.tagName.getText());
      return target?.kind === 'ui' && !PRIMITIVES.has(target.name) ? target.name : undefined;
    }
  }
  return undefined;
}

/**
 * Each class a source writes that sets what the style decides: any such class on a design-system component, the
 * type of a Text or an Icon set directly inside one, and a class that overrides what a `cn-` slot draws in some
 * style, written beside the slot or passed to a composed component that draws the slot.
 */
function overrides(path: string): string[] {
  const file = parse(path);
  const imported = imports(file);
  const found: string[] = [];
  const report = (element: string, name: string, property: string) =>
    found.push(`${relative(SRC, path)}: <${element}> ${name} (${property})`);
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const element = node.tagName.getText();
      const target = imported.get(element);
      for (const attribute of node.attributes.properties) {
        if (!ts.isJsxAttribute(attribute) || attribute.name.getText() !== 'className' || !attribute.initializer)
          continue;
        const names = classStrings(attribute.initializer).flatMap((text) => text.split(/\s+/).filter(Boolean));
        const primitive = target?.kind === 'ui' && PRIMITIVES.has(target.name);
        const around = primitive ? enclosingComponent(node, imported) : undefined;
        const component = target?.kind === 'ui' && !primitive ? target.name : undefined;
        const slots = [
          ...names.filter((name) => name.startsWith('cn-')).map(slotOfToken),
          ...(target?.kind === 'module' ? slotsOf(target.path, target.name) : []),
          ...(!target && /^[A-Z]/.test(element) ? slotsOf(path, element) : []),
        ];
        for (const name of names) {
          const property = decided(name);
          if (!property) continue;
          if (component) {
            if (styled(component) && (!WHERE_DRAWN.has(property) || draws(component, property)))
              report(component, name, property);
          } else if (around) {
            if (TYPE.has(property) && draws(around, property)) report(`${element} in ${around}`, name, property);
          } else {
            const slot = slots.find((candidate) => overridesSlot(candidate, name));
            if (slot) report(`${element} ${slot}`, name, property);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

describe("a design-system component's classes", () => {
  const found = COMPOSERS.flatMap(sources)
    .filter((path) => !portsUpstreamDemo(path))
    .flatMap(overrides);

  it('set nothing its style decides where a composed item renders it', () => {
    expect(found.filter((entry) => !(entry.replace(/ \([^)]+\)$/, '') in KEPT))).toEqual([]);
  });

  it('keep only classes a composed item still writes', () => {
    const written = new Set(found.map((entry) => entry.replace(/ \([^)]+\)$/, '')));
    expect(Object.keys(KEPT).filter((entry) => !written.has(entry))).toEqual([]);
  });
});

/**
 * Every native source that draws markup outside `ui/`: the registry's composed items, hooks and icons, the demos
 * written here rather than ported from upstream's, the preview's own parts, and the preview apps.
 */
const MARKUP = [
  ...['components', 'hooks', 'icons', 'lib'].map((folder) => join(REGISTRY, folder)),
  join(SRC, 'examples'),
  join(SRC, 'preview'),
  ...['native-preview', 'native-preview-uniwind'].map((app) => join(PROJECT, '../../apps', app, 'src')),
];

/** The elements kept drawing a surface of their own, each `<path under src/ or the app>: <element>`, with why. */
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
        if (target?.kind === 'ui' && !PRIMITIVES.has(target.name)) continue;
        const names = classStrings(attribute.initializer).flatMap((text) => text.split(/\s+/).filter(Boolean));
        if (names.some((name) => name.startsWith('cn-')) || !drawsSurface(names)) continue;
        if (target?.kind === 'module' && slotsOf(target.path, target.name).length > 0) continue;
        if (!target && /^[A-Z]/.test(element) && slotsOf(path, element).length > 0) continue;
        const classes = names.filter((name) => SURFACE.has(decided(name) ?? ''));
        found.push(`${relative(SRC, path)}: <${element}> ${classes.join(' ')}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

describe('a surface drawn outside a design-system component', () => {
  const found = MARKUP.filter((path) => existsSync(path))
    .flatMap(sources)
    .filter((path) => !portsUpstreamDemo(path))
    .flatMap(unslotted);
  const element = (entry: string) => entry.slice(0, entry.indexOf('> ') + 1);

  it('takes what its style decides from a slot, so it follows the style in use', () => {
    expect(found.filter((entry) => !(element(entry) in KEPT_SURFACES))).toEqual([]);
  });

  it('keeps only surfaces a source still draws', () => {
    const drawn = new Set(found.map(element));
    expect(Object.keys(KEPT_SURFACES).filter((entry) => !drawn.has(entry))).toEqual([]);
  });
});

/** The families whose looks are all in slots, as on the web, by path under the registry. Markdown's are recorded. */
const SLOTTED_FAMILIES = [
  'components/data-display/chat-message.tsx',
  'components/data-display/detail-card.tsx',
  'components/data-display/file-tree.tsx',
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
  'components/layout/floating-toolbar.tsx',
  'components/layout/panel-header.tsx',
  'components/navigation/tab-bar.tsx',
];

/**
 * The looks kept on an element of those, by why the style does not decide them, each `<path under the registry>: <element>
 * <class>`, as often as the file writes it. The ring is no border, which would be as wide as the handle's line.
 */
const KEPT_LOOKS: Record<string, string[]> = {
  'the colour a row has where its host gives it none': ['components/data-display/chat-message.tsx: <View> bg-primary'],
  "the tone the host gives the card, in the theme's colour of it": [
    'components/data-display/detail-card.tsx: <cva> bg-chart-1',
    'components/data-display/detail-card.tsx: <cva> bg-chart-2',
    'components/data-display/detail-card.tsx: <cva> bg-chart-3',
    'components/data-display/detail-card.tsx: <cva> bg-chart-4',
    'components/data-display/detail-card.tsx: <cva> bg-chart-5',
    'components/data-display/detail-card.tsx: <cva> bg-muted-foreground',
  ],
  "the theme's colour for what the part is, the same in every style": [
    'components/data-display/file-tree.tsx: <Icon> text-primary',
    'components/data-display/pressable-card.tsx: <TextClassContext.Provider> text-muted-foreground',
    'components/feedback/password-strength-card.tsx: <Text> text-foreground',
    'components/feedback/password-strength-card.tsx: <Text> text-muted-foreground',
    'components/feedback/unsaved-changes-toolbar.tsx: <Text> text-destructive',
    'components/general/collapsible-card.tsx: <TextClassContext.Provider> text-card-foreground',
    'components/general/collapsible-card.tsx: <TextClassContext.Provider> text-muted-foreground',
    'components/general/icon-label.tsx: <TextClassContext.Provider> text-muted-foreground',
    'components/navigation/tab-bar.tsx: <TextClassContext.Provider> text-muted-foreground',
    'components/navigation/tab-bar.tsx: <TextClassContext.Provider> text-primary',
  ],
  "a row's depth, which the tree decides": [
    'components/data-display/file-tree.tsx: <View> style:marginStart',
    'components/data-display/file-tree.tsx: <View> style:marginStart',
    'components/data-display/tree-item.tsx: <View> style:paddingStart',
  ],
  "the room of a folder's chevron, which is as wide in every style": [
    'components/data-display/file-tree.tsx: <View> w-4',
  ],
  "the handle's keyboard focus ring, which stands around its line, and a border would take the line's place": [
    'components/data-entry/width-handle.tsx: <View> ring-1',
    'components/data-entry/width-handle.tsx: <View> ring-ring',
  ],
  'the room a pointer presses, which nothing draws': [
    'components/data-entry/width-handle.tsx: <View> style:left',
    'components/data-entry/width-handle.tsx: <View> style:right',
  ],
  "what the status is, in the theme's colour of it": [
    'components/feedback/status-indicator.tsx: <cva> bg-destructive',
    'components/feedback/status-indicator.tsx: <cva> bg-success',
    'components/feedback/status-indicator.tsx: <cva> bg-warning',
  ],
  'where the badge sits on its icon, which is as large in every style': [
    'components/navigation/tab-bar.tsx: <Badge> -top-1',
    'components/navigation/tab-bar.tsx: <Badge> ml-1',
  ],
};

/**
 * The looks each file drew outside a slot when they were first counted, by its path under `packages/native-ui`: a new
 * look, in one of these files or in another, takes a slot in the eight sheets. A look that moves to a slot leaves the
 * list. Demos are not counted, as their source holds no slot in any style.
 *
 * It does not see a class from another file, a called arrow in place, `Map.get`, `classList.add` or a class built as it
 * runs, nor a look that moves to another element of the same tag in its file. A line added to the list passes, so a
 * reader of the change decides whether the look may stand.
 */
const RECORDED = JSON.parse(readFileSync(join(__dirname, 'looks-outside-slots.json'), 'utf8')) as Record<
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
  const files = [join(REGISTRY, 'components'), join(REGISTRY, 'hooks')].flatMap(sources);
  const slotted: string[] = [];
  const written = new Map<string, string[]>();
  for (const path of files) {
    const file = relative(REGISTRY, path);
    const text = readFileSync(path, 'utf8');
    const looks = looksOutsideSlots(text);
    if (SLOTTED_FAMILIES.includes(file)) slotted.push(...looks.map((look) => `${file}: ${look}`));
    else if (looks.length > 0) written.set(relative(PROJECT, path), looks);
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

  it('is looked for in families that are there', () => {
    expect(SLOTTED_FAMILIES.filter((path) => !existsSync(join(REGISTRY, path)))).toEqual([]);
  });
});

/** The zui slots whose ring no device draws, with why. */
const UNDRAWN_RINGS: Record<string, string> = {
  'cn-width-handle': 'the handle rings itself, as a border would be wider than its line',
};

describe("a ring of zui's own slots", () => {
  it('is drawn on a device, or fails the build', () => {
    const written = new Set(
      [join(REGISTRY, 'components'), join(REGISTRY, 'hooks')]
        .flatMap(sources)
        .flatMap((path) => drawnBy(readFileSync(path, 'utf8')))
        .flatMap(({ names }) => names.filter((name) => name.startsWith('cn-')).map(slotOfToken)),
    );
    const zui = new Set(
      STYLES.flatMap((style) => {
        const [, own] = styleSheetIds(style).map((id) => readFileSync(require.resolve(id), 'utf8'));
        return [...parseSlotMap(own)].filter(([, classes]) => classes.some((name) => decided(name) === 'ring'));
      }).map(([slot]) => slot),
    );
    const lost = [...zui]
      .filter((slot) => written.has(slot) && !(slot in UNDRAWN_RINGS))
      .filter((name) => {
        const { classes, unknown } = translateClasses(['ring-[7px]', 'inset-ring-[7px]'], 'uniwind', 'view', '', {
          name,
        });
        return !classes.includes('border-[7px]') && unknown.length < 2;
      });
    expect(zui.size).toBeGreaterThan(0);
    expect(lost).toEqual([]);
  });
});
