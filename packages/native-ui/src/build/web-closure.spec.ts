import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import ts from 'typescript';
import { rewriteWebImports, WEB_ROOT, webClosure, withPortalContainer } from './web-closure';

const PROJECT = join(__dirname, '../..');
const UI_ROOT = dirname(require.resolve('@zeroxsolutions/ui/package.json'));
const WEB_SOURCES = join(UI_ROOT, 'registry/bases/base-ui');
const TREES = join(PROJECT, 'dist/src');
/** The tree the demos, the specs and `tsconfig.examples.json` resolve `@/` to. */
const CHECKED_TREE = join(TREES, 'nativewind-vega');
const EMAIL_EDITOR = 'editor/profiles/email/email-editor.tsx';
/** The files build-registry writes into a tree's closure for its style: its name, and its content's CSS. */
const STYLE_FILES = new Set(['content-style.ts', 'content.css']);

/** Every file under `folder`, relative to it. */
function filesUnder(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)))
    .sort();
}

describe('webClosure', () => {
  it('reaches every file the email editor imports', () => {
    const { files } = webClosure([EMAIL_EDITOR], UI_ROOT);

    expect(files).toEqual(expect.arrayContaining([EMAIL_EDITOR, 'ui/button.tsx', 'lib/utils.ts']));
    expect(files.filter((file) => !existsSync(join(WEB_SOURCES, file)))).toEqual([]);
  });

  it('lists the packages the closure imports', () => {
    const { packages } = webClosure([EMAIL_EDITOR], UI_ROOT);

    expect(packages).toEqual(
      expect.arrayContaining(['@tiptap/react', '@zeroxsolutions/editor-core', '@base-ui/react']),
    );
    expect(packages).not.toContain('react-native');
    // `@base-ui/react/button` and `react-dom/client` are each folded into the package they open with.
    expect(packages.filter((name) => name.split('/').length > (name.startsWith('@') ? 2 : 1))).toEqual([]);
  });
});

describe('rewriteWebImports', () => {
  it("rewrites the web alias into the native item's folder", () => {
    const source = [
      `import { Button } from "@/registry/bases/base-ui/ui/button";`,
      `import type { ClassValue } from '@/registry/bases/base-ui/lib/utils';`,
      `export * from './protocol';`,
      `const lazy = () => import('@/registry/bases/base-ui/editor/math/math');`,
      `const said = '@/registry/bases/base-ui/ui/button';`,
      '',
    ].join('\n');

    expect(rewriteWebImports(source, 'editor/native/example.ts')).toBe(
      [
        `import { Button } from "@/${WEB_ROOT}/ui/button";`,
        `import type { ClassValue } from '@/${WEB_ROOT}/lib/utils';`,
        `export * from './protocol';`,
        `const lazy = () => import('@/${WEB_ROOT}/editor/math/math');`,
        `const said = '@/registry/bases/base-ui/ui/button';`,
        '',
      ].join('\n'),
    );
  });
});

/**
 * The Base UI portals of `source`, read from the file's own imports: every `Portal` read off a namespace a
 * `@base-ui/react` module binds, since Base UI publishes a part only on its component's namespace. One drawn as
 * `<Namespace.Portal>` is missing its container unless it names `container`; one read anywhere else, as an alias,
 * a destructured binding or a value, and a `Portal` imported by name, are missing it too, since no element names it.
 */
function unplacedPortals(source: string, file: string): { portals: number; missing: string[] } {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const namespaces = new Set<string>();
  const missing: string[] = [];
  let portals = 0;
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    if (!statement.moduleSpecifier.text.startsWith('@base-ui/react')) continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
    for (const element of bindings.elements) {
      if ((element.propertyName ?? element.name).getText() === 'Portal') missing.push(`import ${element.getText()}`);
      else namespaces.add(element.name.text);
    }
  }
  const visit = (node: ts.Node): void => {
    if (ts.isBindingElement(node) && (node.propertyName ?? node.name).getText() === 'Portal') {
      missing.push(`binding ${node.getText()}`);
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      node.name.text === 'Portal' &&
      ts.isIdentifier(node.expression) &&
      namespaces.has(node.expression.text) &&
      !ts.isJsxClosingElement(node.parent)
    ) {
      portals += 1;
      const element = node.parent;
      const drawn =
        (ts.isJsxOpeningElement(element) || ts.isJsxSelfClosingElement(element)) && element.tagName === node;
      const named =
        drawn &&
        element.attributes.properties.some(
          (attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText() === 'container',
        );
      if (!named) missing.push(drawn ? `<${node.getText()}>` : node.getText());
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return { portals, missing };
}

describe('withPortalContainer', () => {
  const FILE = 'ui/tooltip.tsx';

  it("gives a portal naming no container the content's, before what it spreads, and imports the hook in the file's own style", () => {
    const source = [
      '"use client"',
      '',
      'import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"',
      'import { cn } from "cn"',
      '',
      'function Content(props) {',
      '  return <TooltipPrimitive.Portal {...props}><div className={cn("a")} /></TooltipPrimitive.Portal>',
      '}',
      '',
    ].join('\n');

    expect(withPortalContainer(source, FILE)).toBe(
      [
        '"use client"',
        '',
        'import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"',
        'import { cn } from "cn"',
        'import { usePortalContainer } from "@/lib/editor-portal-container"',
        '',
        'function Content(props) {',
        '  return <TooltipPrimitive.Portal container={usePortalContainer()} {...props}><div className={cn("a")} /></TooltipPrimitive.Portal>',
        '}',
        '',
      ].join('\n'),
    );
  });

  it('writes the import with single quotes and a semicolon where the file does', () => {
    const source = [
      "import { Popover as PopoverPrimitive } from '@base-ui/react/popover';",
      '',
      'const Popup = () => <PopoverPrimitive.Portal />;',
      '',
    ].join('\n');

    expect(withPortalContainer(source, 'editor/document/ui/rect-popover.tsx')).toBe(
      [
        "import { Popover as PopoverPrimitive } from '@base-ui/react/popover';",
        "import { usePortalContainer } from '@/lib/editor-portal-container';",
        '',
        'const Popup = () => <PopoverPrimitive.Portal container={usePortalContainer()} />;',
        '',
      ].join('\n'),
    );
  });

  it('leaves a portal that names its own container as it is', () => {
    const source = [
      "import { Popover as PopoverPrimitive } from '@base-ui/react/popover';",
      '',
      'const Popup = ({ into }) => <PopoverPrimitive.Portal container={into} />;',
      '',
    ].join('\n');

    expect(withPortalContainer(source, FILE)).toBe(source);
  });

  it('refuses a file that draws a portal and imports nothing', () => {
    expect(() => withPortalContainer('const Popup = () => <PopoverPrimitive.Portal />;\n', FILE)).toThrow(
      `${FILE} draws a Portal and imports nothing to place the hook after`,
    );
  });

  it('refuses a file that already binds the name of the hook', () => {
    const source = [
      "import { Popover as PopoverPrimitive } from '@base-ui/react/popover';",
      '',
      'const usePortalContainer = () => undefined;',
      'const Popup = () => <PopoverPrimitive.Portal />;',
      '',
    ].join('\n');

    expect(() => withPortalContainer(source, FILE)).toThrow(`${FILE} already binds usePortalContainer`);
  });
});

describe("the guard's portal finder", () => {
  it('counts a portal imported by name, aliased or destructured as one with no container', () => {
    const source = [
      "import { Portal } from '@base-ui/react/portal';",
      "import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';",
      'const Aliased = TooltipPrimitive.Portal;',
      'const { Portal: Destructured } = TooltipPrimitive;',
      'const Drawn = () => <TooltipPrimitive.Portal container={null}></TooltipPrimitive.Portal>;',
      '',
    ].join('\n');

    expect(unplacedPortals(source, 'ui/tooltip.tsx')).toEqual({
      portals: 2,
      missing: ['import Portal', 'TooltipPrimitive.Portal', 'binding Portal: Destructured'],
    });
  });
});

describe('the web closure each tree holds', () => {
  const webFolder = (tree: string): string => join(TREES, tree, WEB_ROOT);

  it('holds the web sources with only their alias and their portals rewritten, alike in every tree but its style files', () => {
    const checked = filesUnder(join(CHECKED_TREE, WEB_ROOT));
    const copied = checked.filter((file) => !STYLE_FILES.has(file));

    // The checked tree holds the web's sources as they are, only their alias and their portals rewritten.
    expect(copied).toContain(EMAIL_EDITOR);
    for (const file of copied) {
      expect(readFileSync(join(CHECKED_TREE, WEB_ROOT, file), 'utf8')).toBe(
        withPortalContainer(rewriteWebImports(readFileSync(join(WEB_SOURCES, file), 'utf8'), file), file),
      );
    }
    const trees = readdirSync(TREES).sort();
    expect(trees).toHaveLength(16);
    for (const tree of trees) {
      expect(filesUnder(webFolder(tree))).toEqual(checked);
      for (const file of copied) {
        expect(readFileSync(join(webFolder(tree), file), 'utf8')).toBe(
          readFileSync(join(CHECKED_TREE, WEB_ROOT, file), 'utf8'),
        );
      }
      const { CONTENT_STYLE } = require(join(webFolder(tree), 'content-style.ts')) as { CONTENT_STYLE: string };
      expect(CONTENT_STYLE).toBe(tree.slice(tree.indexOf('-') + 1));
      // Each engine's tree of a style draws its content with the same sheet.
      expect(readFileSync(join(webFolder(tree), 'content.css'), 'utf8')).toBe(
        readFileSync(join(TREES, `nativewind-${CONTENT_STYLE}`, WEB_ROOT, 'content.css'), 'utf8'),
      );
    }
  });

  it("mounts every Base UI portal of the closure in the content's portal container, in every tree", () => {
    const missing: string[] = [];
    let portals = 0;
    for (const tree of readdirSync(TREES).sort()) {
      for (const file of filesUnder(webFolder(tree)).filter((path) => path.endsWith('.tsx'))) {
        const found = unplacedPortals(readFileSync(join(webFolder(tree), file), 'utf8'), file);
        portals += found.portals;
        missing.push(...found.missing.map((portal) => `${tree}/${file}: ${portal}`));
      }
    }

    expect(portals).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });

  it('a type error in the emitted closure turns typecheck red', () => {
    const config = ts.getParsedCommandLineOfConfigFile(
      join(PROJECT, 'tsconfig.examples.json'),
      {},
      {
        ...ts.sys,
        onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
          throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
        },
      },
    );
    if (config === undefined) throw new Error('tsconfig.examples.json could not be read');
    const emailEditor = join(CHECKED_TREE, WEB_ROOT, EMAIL_EDITOR);
    expect(config.fileNames).toContain(emailEditor);

    // One root of the config's many: `composite` would report every file it imports as unlisted.
    const options = { ...config.options, composite: false };
    const host = ts.createCompilerHost(options);
    const readFile = host.readFile.bind(host);
    host.readFile = (file) =>
      file === emailEditor ? `${readFile(file)}\nexport const broken: number = 'a string';\n` : readFile(file);
    const program = ts.createProgram([emailEditor], options, host);
    const errors = program
      .getSemanticDiagnostics(program.getSourceFile(emailEditor))
      .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));

    // The one error is the break: every import of the copy resolves under the config.
    expect(errors).toEqual(["Type 'string' is not assignable to type 'number'."]);
  });
});
