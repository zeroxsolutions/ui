/**
 * The stylesheet a native editor's DOM component loads: the web editor's CSS compiled for one style and
 * kept on that style's content root, because the web export of the preview loads every style's sheet into
 * one page beside React Native Web's own styles.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import tailwindcss from '@tailwindcss/postcss';
import postcss, { type AtRule, type Container, type Document, type Root, type Rule } from 'postcss';
import selectorParser, { type Selector } from 'postcss-selector-parser';
import { styleSheetIds, type Style } from './style-sheet.ts';

/** The web registry's stylesheet, whose `@import`s bring Tailwind, tw-animate, shadcn's sheet and Geist. */
const ITEMS_SHEET = '@zeroxsolutions/ui/registry/bases/base-ui/styles.css';
/** The editor's own sheet, which brings KaTeX's and the typography plugin. */
const EDITOR_SHEET = '@zeroxsolutions/ui/registry/bases/base-ui/editor/styles.css';

/**
 * The layers whose rules draw a class an element is given. A rule outside them, such as preflight's `*`,
 * a token block or `.dark`, also applies to the content root itself.
 */
const CLASS_LAYERS = new Set(['components', 'utilities']);

/** What stands for the page's root in a sheet written for a whole page. */
const PAGE_ROOTS = new Set([':root', ':host', 'html', 'body']);

/** The pseudo-elements CSS 2 wrote with one colon, which a browser still reads as pseudo-elements. */
const LEGACY_PSEUDO_ELEMENTS = new Set([':before', ':after', ':first-line', ':first-letter']);

/** A font file format a WebView of every supported platform reads. */
const WOFF2 = /^woff2(?:-variations)?$/;

/** Whether `rule` sits inside a `@keyframes`, whose selectors are steps rather than elements. */
function isKeyframe(rule: Rule): boolean {
  for (let parent: Container | Document | undefined = rule.parent; parent !== undefined; parent = parent.parent) {
    if (parent.type === 'atrule' && (parent as AtRule).name.endsWith('keyframes')) return true;
  }
  return false;
}

/** Whether `rule` sits in one of the {@link CLASS_LAYERS}. */
function isInClassLayer(rule: Rule): boolean {
  for (let parent: Container | Document | undefined = rule.parent; parent !== undefined; parent = parent.parent) {
    if (parent.type === 'atrule' && (parent as AtRule).name === 'layer') {
      if (CLASS_LAYERS.has((parent as AtRule).params.trim())) return true;
    }
  }
  return false;
}

/** The nodes of `selector` up to its first combinator. */
function firstCompound(selector: Selector): selectorParser.Node[] {
  const compound: selectorParser.Node[] = [];
  for (const node of selector.nodes) {
    if (node.type === 'combinator') break;
    compound.push(node);
  }
  return compound;
}

/**
 * `selectors` kept on the root of `style`: a selector already under `.style-<style>` as it is, a page root
 * (`:root`, `html`) rewritten to the content root, and any other selector put under it, with the root
 * itself matched too where `onRootToo` says. The root is written in `:where()`, which adds no specificity.
 */
function scopeSelectors(selectors: string, style: Style, onRootToo: boolean): string {
  const scope = `style-${style}`;
  const root = (): selectorParser.Pseudo =>
    selectorParser.pseudo({
      value: ':where',
      nodes: [selectorParser.selector({ nodes: [selectorParser.className({ value: scope })], value: '' })],
    });
  const scoped = new Set<string>();
  selectorParser((list) => {
    list.each((selector) => {
      const compound = firstCompound(selector);
      if (compound.some((node) => node.type === 'class' && node.value === scope)) {
        scoped.add(selector.toString().trim());
        return;
      }
      const pageRoot = compound.find(
        (node) => (node.type === 'tag' || node.type === 'pseudo') && PAGE_ROOTS.has(node.value.toLowerCase()),
      );
      if (pageRoot !== undefined) {
        pageRoot.replaceWith(root());
        scoped.add(selector.toString().trim());
        return;
      }
      if (onRootToo) {
        const onRoot = selector.clone();
        const pseudoElement = firstCompound(onRoot).find(
          (node) => node.type === 'pseudo' && (node.value.startsWith('::') || LEGACY_PSEUDO_ELEMENTS.has(node.value)),
        );
        if (pseudoElement === undefined) onRoot.insertAfter(firstCompound(onRoot).at(-1)!, root());
        else onRoot.insertBefore(pseudoElement, root());
        scoped.add(onRoot.toString().trim());
      }
      const under = selector.clone();
      under.prepend(selectorParser.combinator({ value: ' ' }));
      under.prepend(root());
      scoped.add(under.toString().trim());
    });
  }).processSync(selectors);
  return [...scoped].join(', ');
}

/** Puts every rule of `css` but a keyframe step on the content root of `style`. */
function scopeToRoot(css: Root, style: Style): void {
  css.walkRules((rule) => {
    if (isKeyframe(rule)) return;
    rule.selector = scopeSelectors(rule.selector, style, !isInClassLayer(rule));
  });
}

/** The at-rules that name a thing rather than style an element, which stay outside every layer. */
const DEFINITIONS = new Set(['property', 'font-face', 'keyframes', 'layer', 'import', 'charset']);

/** The layer the content's own unlayered rules move to, after Tailwind's, so they still beat its utilities. */
const CONTENT_LAYER = 'content';

/**
 * Keeps the page's own sheet off the content of `style`. On a web export the content shares the page with the
 * app's sheet, whose rules sit in no layer and so beat every layered rule of the content, whatever their
 * specificity: NativeWind's preflight took the headings' weight and the lists' bullets. The content's rules that
 * sit in no layer move to a last layer of their own, and one rule outside every layer turns each declaration the
 * page's sheet gives an element of the content back to the content's layers. Its `:not()` of an id no element
 * holds gives it an id's specificity, so a page's class or element rule cannot outrank it. On a device the WebView
 * holds no other sheet, and the rule changes nothing.
 */
function isolateFromPage(css: Root, style: Style): void {
  const unlayered = css.nodes.filter(
    (node) => node.type === 'rule' || (node.type === 'atrule' && !DEFINITIONS.has(node.name)),
  );
  const layer = postcss.atRule({ name: 'layer', params: CONTENT_LAYER });
  for (const node of unlayered) layer.append(node.remove());
  css.append(layer);
  const root = `.style-${style}:not(#style-${style}-content)`;
  css.append(
    postcss.rule({
      selector: [
        root,
        `${root} *`,
        `${root} ::before`,
        `${root} ::after`,
        `${root} ::marker`,
        `${root} ::placeholder`,
      ].join(', '),
      nodes: [postcss.decl({ prop: 'all', value: 'revert-layer' })],
    }),
  );
}

/**
 * Replaces each `@font-face` source of `css` with its woff2 file, inlined, since a registry item ships text
 * files only. A source's relative `url()` is read from `from`'s folder.
 * @throws {Error} `<family> has no woff2 source` for a face with no woff2 file
 */
function inlineFonts(css: Root, from: string): void {
  css.walkAtRules('font-face', (fontFace) => {
    fontFace.walkDecls('src', (src) => {
      const woff2 = [...src.value.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)\s*format\(\s*["']?([\w-]+)["']?\s*\)/g)]
        .filter(([, , format]) => WOFF2.test(format))
        .map(([, url, format]) => {
          const data = readFileSync(resolve(dirname(from), url)).toString('base64');
          return `url("data:font/woff2;base64,${data}") format("${format}")`;
        });
      if (woff2.length === 0) {
        const family = fontFace.nodes?.find((node) => node.type === 'decl' && node.prop === 'font-family');
        throw new Error(`${family?.toString() ?? src.value} has no woff2 source`);
      }
      src.value = woff2.join(', ');
    });
  });
}

/**
 * The CSS of the web editor's content in `style`, light and dark: Tailwind 4 compiled once over the web
 * registry's stylesheet, the editor's, then upstream's and zui's sheets of `style` in the components layer,
 * in the order `packages/ui/test/docs-zone.css` imports them, since a slot applies utilities only the first
 * defines. Only the classes written in the closure are generated.
 *
 * Every rule applies under an element with the class `style-<style>`, and to that element; `.dark` on it
 * draws the dark theme. A page's own sheet beside it cannot override it. `@property`, `@keyframes` and `@font-face` stay global, and come out the same in
 * every style. Fonts are inlined as woff2.
 * @param closureRoot - the folder of the emitted web closure, `components/editor/web` of a tree; the sheets
 * are resolved from the packages its project installs
 */
export async function compileContentCss(style: Style, closureRoot: string): Promise<string> {
  const { resolve: resolveSheet } = createRequire(join(closureRoot, 'content.css'));
  const itemsSheet = resolveSheet(ITEMS_SHEET);
  const [upstreamSheet, zuiSheet] = styleSheetIds(style).map((id) => resolveSheet(id));
  const entry = [
    `@import '${itemsSheet}';`,
    `@import '${resolveSheet(EDITOR_SHEET)}';`,
    `@import '${upstreamSheet}' layer(components);`,
    `@import '${zuiSheet}' layer(components);`,
    `@source '${closureRoot}';`,
  ].join('\n');
  // The entry stands beside the items' sheet, so Tailwind rewrites every url() relative to that folder.
  const from = join(dirname(itemsSheet), 'content.css');
  const compiled = await postcss([tailwindcss({ base: closureRoot, optimize: true })]).process(entry, { from });
  const css = compiled.root;
  scopeToRoot(css, style);
  isolateFromPage(css, style);
  inlineFonts(css, from);
  return css.toString();
}
