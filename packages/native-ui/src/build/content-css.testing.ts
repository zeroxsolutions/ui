/**
 * What the content CSS specs read of a compiled sheet. Run it in Node: Tailwind's compiler loads modules
 * only Node's own loader reads, and Jest's module map sends postcss's `./input` to the Input item.
 */
import postcss, { type AtRule, type Container, type Document } from 'postcss';
import { compileContentCss } from './content-css.ts';
import type { Style } from './style-sheet.ts';

/** The at-rules a page holds once, whichever styles' sheets it loads. */
const GLOBAL_AT_RULES = new Set(['property', 'keyframes', 'font-face']);

/** A compiled content sheet, taken apart. */
export interface ContentCssParts {
  /** Each selector outside `@keyframes`, one per selector of a list. */
  selectors: string[];
  /** Each `@property`, `@keyframes` and `@font-face` as written, and whether it sits outside every rule. */
  globalAtRules: { text: string; global: boolean }[];
  /** Each `url()` of an `@font-face` source. */
  fontSources: string[];
  /** Each rule outside every `@layer` and `@keyframes`, as its declarations read. */
  unlayeredRules: string[];
}

/** Whether `node` sits inside a `@layer`. */
function isInLayer(node: { parent: Container | Document | undefined }): boolean {
  for (let parent: Container | Document | undefined = node.parent; parent !== undefined; parent = parent.parent) {
    if (parent.type === 'atrule' && (parent as AtRule).name === 'layer') return true;
  }
  return false;
}

/** Whether `node` sits inside a `@keyframes`. */
function isInKeyframes(node: { parent: Container | Document | undefined }): boolean {
  for (let parent: Container | Document | undefined = node.parent; parent !== undefined; parent = parent.parent) {
    if (parent.type === 'atrule' && (parent as AtRule).name.endsWith('keyframes')) return true;
  }
  return false;
}

/** {@link compileContentCss}'s sheet for `style`, taken apart. */
export async function contentCssParts(style: Style, closureRoot: string): Promise<ContentCssParts> {
  const css = postcss.parse(await compileContentCss(style, closureRoot));
  const parts: ContentCssParts = { selectors: [], globalAtRules: [], fontSources: [], unlayeredRules: [] };
  css.walkRules((rule) => {
    if (isInKeyframes(rule)) return;
    parts.selectors.push(...rule.selectors);
    if (!isInLayer(rule))
      parts.unlayeredRules.push(
        rule.nodes.map((node) => (node.type === 'decl' ? `${node.prop}: ${node.value}` : node.toString())).join('; '),
      );
  });
  css.walkAtRules((atRule) => {
    if (!GLOBAL_AT_RULES.has(atRule.name.replace(/^-\w+-/, ''))) return;
    parts.globalAtRules.push({ text: atRule.toString(), global: atRule.parent?.type === 'root' });
    if (atRule.name !== 'font-face') return;
    atRule.walkDecls('src', (src) => {
      parts.fontSources.push(...(src.value.match(/url\([^)]*\)/g) ?? []));
    });
  });
  return parts;
}
