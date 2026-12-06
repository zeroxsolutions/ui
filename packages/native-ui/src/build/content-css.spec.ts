/**
 * @jest-environment node
 */
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { JSDOM } from 'jsdom';
import selectorParser from 'postcss-selector-parser';
import type { ContentCssParts } from './content-css.testing';
import { STYLES, type Style } from './style-sheet';
import { WEB_ROOT } from './web-closure';

/** The closure build-registry emits into the tree the specs resolve `@/` to. */
const CLOSURE = join(__dirname, '../..', 'dist/src/nativewind-vega', WEB_ROOT);
const PARTS_MODULE = join(__dirname, 'content-css.testing.ts');
const COMPILE_DEADLINE = 120_000;

/** Each style's compile, made once for every case that reads it. */
const compiles = new Map<Style, Promise<ContentCssParts>>();

/** `compileContentCss(style, CLOSURE)` taken apart, in Node, as build-registry runs it; compiled once per style. */
function compiled(style: Style): Promise<ContentCssParts> {
  const known = compiles.get(style);
  if (known !== undefined) return known;
  const compiling = compileInNode(style);
  compiles.set(style, compiling);
  return compiling;
}

/** `compileContentCss(style, CLOSURE)` taken apart, in a Node child process. */
async function compileInNode(style: Style): Promise<ContentCssParts> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [
      '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
      '--input-type=module',
      '--eval',
      `const { contentCssParts } = await import(${JSON.stringify(PARTS_MODULE)});
process.stdout.write(JSON.stringify(await contentCssParts(process.argv[1], process.argv[2])));`,
      style,
      CLOSURE,
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  return JSON.parse(stdout) as ContentCssParts;
}

/**
 * `selector` with every condition but a `style-` class dropped, so that an element it leaves unmatched is
 * one the full selector cannot match either, whatever classes, attributes or state the element takes.
 */
function rootSkeleton(selector: string): string {
  return selectorParser((selectors) => {
    selectors.each((one) => {
      const compounds: string[][] = [[]];
      one.each((node) => {
        if (node.type === 'combinator') {
          compounds.push([node.value.trim() === '' ? ' ' : node.value.trim()], []);
          return;
        }
        const roots: string[] = [];
        if (node.type === 'class' && node.value.startsWith('style-')) roots.push(node.value);
        if (node.type === 'pseudo' && (node.value === ':where' || node.value === ':is')) {
          node.walkClasses((inner) => {
            if (inner.value.startsWith('style-') && node.nodes.length === 1 && node.nodes[0].nodes.length === 1) {
              roots.push(inner.value);
            }
          });
        }
        compounds[compounds.length - 1].push(...roots.map((root) => `.${root}`));
      });
      const written = compounds
        .map((compound, index) => (index % 2 === 1 ? compound.join('') : compound.join('') || '*'))
        .join('');
      one.replaceWith(selectorParser.string({ value: written }));
    });
  }).processSync(selector);
}

/** The selectors of `parts` that match one of `elements`, read through {@link rootSkeleton}. */
function selectorsMatching(parts: ContentCssParts, elements: readonly Element[]): string[] {
  return parts.selectors.filter((selector) => {
    const skeleton = rootSkeleton(selector);
    return elements.some((element) => element.matches(skeleton));
  });
}

/** A page holding `body`, as a browser parses it. */
function page(body: string): Document {
  return new JSDOM(`<!doctype html><html><body>${body}</body></html>`).window.document;
}

/** A content root of `style` in the dark theme, with a portal container and a block inside it. */
function contentRoot(style: Style): Element[] {
  const root = page(
    `<div class="style-${style} dark"><p><span></span></p><div class="style-${style} dark"></div></div>`,
  );
  return [...root.body.querySelectorAll('*')];
}

describe('compileContentCss', () => {
  it(
    "keeps each style's rules on its own root",
    async () => {
      const [vega, lyra] = await Promise.all([compiled('vega'), compiled('lyra')]);

      expect(selectorsMatching(vega, contentRoot('vega')).length).toBeGreaterThan(0);
      expect(selectorsMatching(vega, contentRoot('lyra'))).toEqual([]);
      expect(selectorsMatching(lyra, contentRoot('lyra')).length).toBeGreaterThan(0);
      expect(selectorsMatching(lyra, contentRoot('vega'))).toEqual([]);
    },
    COMPILE_DEADLINE,
  );

  it(
    'reaches nothing outside the content root',
    async () => {
      const vega = await compiled('vega');
      const withContent = page('<main><p><span></span></p></main><div class="style-vega dark"><p></p></div>');
      const outside = [
        withContent.documentElement,
        withContent.body,
        ...withContent.body.querySelectorAll('main, main *'),
      ];

      expect(selectorsMatching(vega, outside)).toEqual([]);
    },
    COMPILE_DEADLINE,
  );

  it(
    'keeps @property, @keyframes and @font-face global and equal in the eight outputs',
    async () => {
      const outputs = await Promise.all(STYLES.map(compiled));
      const [first, ...others] = outputs.map((parts) => parts.globalAtRules);

      for (const kind of ['@property', '@keyframes', '@font-face']) {
        expect(first.filter(({ text }) => text.startsWith(kind)).length).toBeGreaterThan(0);
      }
      expect(first.filter(({ global }) => !global)).toEqual([]);
      for (const other of others) expect(other).toEqual(first);
    },
    COMPILE_DEADLINE,
  );

  it(
    "turns what a page's own sheet gives the content back to the content's rules, which all sit in layers",
    async () => {
      const { unlayeredRules } = await compiled('vega');

      expect(unlayeredRules).toEqual(['all: revert-layer']);
    },
    COMPILE_DEADLINE,
  );

  it(
    'carries its fonts in the sheet as woff2',
    async () => {
      const { fontSources } = await compiled('vega');

      expect(fontSources.length).toBeGreaterThan(0);
      expect(fontSources.filter((source) => !source.startsWith('url("data:font/woff2;base64,'))).toEqual([]);
    },
    COMPILE_DEADLINE,
  );
});
