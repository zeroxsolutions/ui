import ts from 'typescript';

/** Each kind of look a style could draw otherwise, and the utilities that draw it. One that clears a look is none. */
const LOOKS: [kind: string, utility: RegExp][] = [
  ['border', /^(border|outline|divide)(-(?!0$|none$|hidden$|transparent$|collapse$|separate$)|$)/],
  ['radius', /^rounded(-(?!none$|0$|\[inherit\]$)|$)/],
  ['shadow', /^(inset-|drop-|text-)?shadow(-(?!none$)|$)/],
  ['ring', /^(inset-)?ring(-(?!0$|transparent$)|$)/],
  ['backdrop', /^(backdrop|blur|brightness|saturate)-/],
  ['fill', /^(bg|from|via|to)-(?!transparent$|none$|clip-|origin-|no-repeat$|repeat|cover$|contain$|center$)/],
  ['opacity', /^opacity-(?!0$|100$)/],
  ['type size', /^text-(xs|sm|base|lg|\d?xl|\[(length:[^\]]+|[\d.]+(px|rem|em))\])(\/|$)/],
  ['faded colour', /^(text|fill|stroke|decoration|placeholder)-[\w-]+\/[\w.[\]()-]+$/],
  [
    'colour',
    /^(text|fill|stroke|decoration|placeholder|caret)-(?!left$|center$|right$|justify$|start$|end$|wrap$|nowrap$|balance$|pretty$|ellipsis$|clip$|inherit$|current$|transparent$|none$|solid$|double$|dotted$|dashed$|wavy$|auto$|from-font$|box-|opacity-|\d)/,
  ],
  ['underline offset', /^underline-offset-(?!auto$)/],
  ['margin', /^m([xytrblse]|bs|be)?-(?!0$|auto$)/],
  ['weight', /^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/],
  ['leading', /^leading-/],
  ['tracking', /^tracking-/],
  ['padding', /^p[xytrblse]?-(?!0$)/],
  ['gap', /^(gap|space)(-[xy])?-(?!0$)/],
  ['size', /^((min|max)-)?(h|w|size)-([1-9][\d.]*|0\.\d+|px|\[[^\]%]+\]|\([^)]+\))$/],
  ['size', /^max-w-(\d?x[sl]|sm|md|lg|prose)$/],
  ['inset', /^(inset(-[xy])?|top|right|bottom|left|start|end)-([1-9][\d.]*|0\.\d+|px|\[[^\]%]+\])$/],
];

/** The CSS properties an inline style draws each of those looks with. */
const STYLE_LOOKS: [kind: string, property: RegExp][] = [
  ['border', /^(border(?!Radius|(Top|Bottom|Start|End)(Left|Right|Start|End)Radius|Collapse)|outline)/],
  ['radius', /Radius$/],
  ['shadow', /^(box|text)?[sS]hadow|^elevation$/],
  ['backdrop', /^(backdropF|f)ilter$/],
  ['fill', /^background/],
  ['opacity', /^opacity$/],
  ['colour', /^(color|fill|stroke|caretColor|textDecorationColor)$/],
  ['underline offset', /^textUnderlineOffset$/],
  ['margin', /^margin/],
  ['type size', /^fontSize$/],
  ['weight', /^fontWeight$/],
  ['leading', /^lineHeight$/],
  ['tracking', /^letterSpacing$/],
  ['padding', /^padding/],
  ['gap', /^(gap|rowGap|columnGap)$/],
  ['size', /^(min|max)?(width|height|Width|Height)$/],
  ['inset', /^(inset\w*|top|right|bottom|left|start|end)$/],
];

/** The looks a place decides as it runs, such as a width it measured, where a style could write only a constant. */
const MEASURED = new Set(['size', 'inset']);

/** The utility a class draws, with its variants, its important mark and its negative sign dropped. */
function utilityOf(name: string): string {
  let depth = 0;
  let start = 0;
  for (let index = 0; index < name.length; index++) {
    if ('[('.includes(name[index])) depth++;
    else if ('])'.includes(name[index])) depth--;
    else if (name[index] === ':' && depth === 0) start = index + 1;
  }
  return name.slice(start).replace(/^!|!$/g, '').replace(/^-/, '');
}

/** The kind of look `name` draws, a class or an inline style's `style:<property>`; none where it draws no look. */
export function lookOf(name: string): string | undefined {
  const [, property] = /^style:(\w+)$/.exec(name) ?? [];
  return property
    ? STYLE_LOOKS.find(([, pattern]) => pattern.test(property))?.[0]
    : LOOKS.find(([, pattern]) => pattern.test(utilityOf(name)))?.[0];
}

/** An element of a source, or a recipe, with every class it can draw and, as `style:<property>`, its inline style. */
export interface Drawn {
  element: string;
  names: string[];
}

const isClassMerge = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) && ts.isIdentifier(node.expression) && /^(cn|clsx|cx|twMerge)$/.test(node.expression.text);

const isRecipe = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'cva';

const ASSIGNMENTS = new Set([
  ts.SyntaxKind.EqualsToken,
  ts.SyntaxKind.PlusEqualsToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken,
  ts.SyntaxKind.BarBarEqualsToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken,
]);

/** The methods that hand on the classes of what they are called on, such as an array's `join`. */
const HANDS_ON = new Set(['join', 'filter', 'flat', 'concat', 'trim']);

/** Each element and recipe of the source in `text`, with what it draws. */
export function drawnBy(text: string): Drawn[] {
  const file = ts.createSourceFile('source.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: Drawn[] = [];
  const declared = new Map<string, ts.Node[]>();
  const declares = (name: string, node: ts.Node): void => {
    declared.set(name, [...(declared.get(name) ?? []), node]);
  };
  const declare = (node: ts.Node): void => {
    // A variable, a parameter, or a property taken apart, with what it starts as or falls back to.
    if (
      (ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node)) &&
      ts.isIdentifier(node.name) &&
      node.initializer
    )
      declares(node.name.text, node.initializer);
    if (ts.isFunctionDeclaration(node) && node.name && node.body) declares(node.name.text, node.body);
    if (ts.isBinaryExpression(node) && ASSIGNMENTS.has(node.operatorToken.kind) && ts.isIdentifier(node.left))
      declares(node.left.text, node.right);
    ts.forEachChild(node, declare);
  };
  declare(file);
  const read = new Set<ts.Node>();
  const merges: ts.Node[] = [];

  /** What `name` is declared as, read once on a path, since a declaration can name itself. */
  const through = (name: string, path: ReadonlySet<ts.Node>, next: typeof classes): string[] =>
    (declared.get(name) ?? [])
      .filter((node) => !path.has(node))
      .flatMap((node) => {
        read.add(node);
        return next(node, new Set([...path, node]));
      });

  /** The class strings `node` can come to: a name it reads is followed to what it is declared as in the file. */
  const classes = (node: ts.Node, path: ReadonlySet<ts.Node> = new Set()): string[] => {
    const all = (nodes: readonly ts.Node[]) => nodes.flatMap((child) => classes(child, path));
    if (ts.isStringLiteralLike(node)) return [node.text];
    if (ts.isTemplateExpression(node))
      return [node.head.text, ...node.templateSpans.flatMap((s) => [s.literal.text, ...classes(s.expression, path)])];
    if (ts.isIdentifier(node)) return through(node.text, path, classes);
    if (ts.isConditionalExpression(node)) return all([node.whenTrue, node.whenFalse]);
    if (ts.isBinaryExpression(node))
      return node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
        ? classes(node.right, path)
        : all([node.left, node.right]);
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node))
      return classes(node.expression, path);
    if (isRecipe(node)) return [];
    if (isClassMerge(node))
      // An object a class merge takes names its classes by key; one it reads a class out of holds them as values.
      return node.arguments.flatMap((argument) =>
        ts.isObjectLiteralExpression(argument)
          ? argument.properties.flatMap((property) =>
              property.name && !ts.isComputedPropertyName(property.name) ? [property.name.text] : [],
            )
          : classes(argument, path),
      );
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      HANDS_ON.has(node.expression.name.text)
    )
      return all([node.expression.expression, ...(node.expression.name.text === 'concat' ? node.arguments : [])]);
    if (ts.isCallExpression(node))
      return all([...(ts.isIdentifier(node.expression) ? [node.expression] : []), ...node.arguments]);
    if (ts.isPropertyAssignment(node)) return classes(node.initializer, path);
    if (ts.isBlock(node) || ts.isIfStatement(node) || ts.isSwitchStatement(node) || ts.isCaseBlock(node))
      return returned(node).flatMap((value) => classes(value, path));
    if (ts.isFunctionLike(node)) return 'body' in node && node.body ? classes(node.body as ts.Node, path) : [];
    if (ts.isTypeNode(node)) return [];
    const inside: ts.Node[] = [];
    ts.forEachChild(node, (child) => void inside.push(child));
    return all(inside);
  };

  /** The expressions `node` returns, past the functions inside it. */
  const returned = (node: ts.Node): ts.Node[] => {
    const values: ts.Node[] = [];
    const visit = (child: ts.Node): void => {
      if (ts.isReturnStatement(child) && child.expression) values.push(child.expression);
      else if (!ts.isFunctionLike(child)) ts.forEachChild(child, visit);
    };
    ts.forEachChild(node, visit);
    return values;
  };

  /** The properties an inline style can set, each with what it sets it to. */
  const styles = (node: ts.Node, path: ReadonlySet<ts.Node> = new Set()): string[] => {
    if (ts.isIdentifier(node)) return through(node.text, path, styles);
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) return styles(node.expression, path);
    if (ts.isConditionalExpression(node)) return [...styles(node.whenTrue, path), ...styles(node.whenFalse, path)];
    if (ts.isPropertyAssignment(node) && !ts.isComputedPropertyName(node.name)) {
      const inner = node.initializer;
      if (ts.isObjectLiteralExpression(inner)) return styles(inner, path);
      const kind = lookOf(`style:${node.name.text}`);
      const constant = ts.isNumericLiteral(inner) || ts.isStringLiteralLike(inner) || ts.isPrefixUnaryExpression(inner);
      const clears = constant && /^['"]?(0|none|transparent|auto|inherit|\d+%)(px)?['"]?$/.test(inner.getText());
      return kind === undefined || clears || (MEASURED.has(kind) && !constant) ? [] : [`style:${node.name.text}`];
    }
    if (ts.isShorthandPropertyAssignment(node))
      return lookOf(`style:${node.name.text}`) && !MEASURED.has(lookOf(`style:${node.name.text}`) ?? '')
        ? [`style:${node.name.text}`]
        : [];
    if (ts.isBlock(node)) return returned(node).flatMap((value) => styles(value, path));
    if (ts.isTypeNode(node)) return [];
    const inside: ts.Node[] = [];
    ts.forEachChild(node, (child) => void inside.push(child));
    return inside.flatMap((child) => styles(child, path));
  };

  const add = (element: string, texts: string[], set: string[] = []) =>
    found.push({ element, names: [...texts.flatMap((value) => value.split(/\s+/).filter(Boolean)), ...set] });
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attributes = node.attributes.properties.filter((attribute) => ts.isJsxAttribute(attribute));
      const of = (pattern: RegExp) =>
        attributes.flatMap((attribute) =>
          pattern.test(attribute.name.getText()) && attribute.initializer ? [attribute.initializer] : [],
        );
      const context = /ClassContext\.Provider$/.test(node.tagName.getText()) ? /^value$/ : /lassName$/;
      const initializers = of(context);
      for (const initializer of initializers) read.add(initializer);
      add(
        node.tagName.getText(),
        initializers.flatMap((initializer) => classes(initializer)),
        of(/(^s|S)tyle$/).flatMap((initializer) => styles(initializer)),
      );
      ts.forEachChild(node, visit);
      return;
    }
    if (isRecipe(node)) {
      const inside: string[] = [];
      const collect = (child: ts.Node): void => {
        if (ts.isStringLiteralLike(child)) inside.push(child.text);
        else if (ts.isTemplateExpression(child)) inside.push(...classes(child));
        ts.forEachChild(child, collect);
      };
      for (const argument of node.arguments) collect(argument);
      add('cva', inside);
      return;
    }
    if (ts.isPropertyAssignment(node) && /lassName$/.test(node.name.getText())) {
      read.add(node.initializer);
      add(node.name.getText(), classes(node.initializer));
    }
    if (ts.isPropertyAssignment(node) && node.name.getText() === 'class') add('class', classes(node.initializer));
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      /\.className$/.test(node.left.getText())
    )
      add('className', classes(node.right));
    if (isClassMerge(node)) merges.push(node);
    ts.forEachChild(node, visit);
  };
  visit(file);
  // A merge nothing above has read is handed to what this file does not show.
  for (const merge of merges) {
    let around: ts.Node | undefined = merge;
    while (around && !read.has(around)) around = around.parent;
    if (!around) add('cn', classes(merge));
  }
  return found;
}

/** What `text` draws outside a slot: `<element> <look>` for each look of each of its elements, as often as it does. */
export function looksOutsideSlots(text: string, of: (drawn: Drawn) => boolean = () => true): string[] {
  return drawnBy(text)
    .filter(of)
    .flatMap(({ element, names }) =>
      names.filter((name) => lookOf(name) !== undefined).map((name) => `<${element}> ${name}`),
    )
    .sort();
}
