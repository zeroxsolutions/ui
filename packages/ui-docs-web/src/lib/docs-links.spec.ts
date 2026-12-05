// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../../../..');

/** The folders whose pages `/docs` serves, by the path under it: this package's, and the editor zone's. */
const CONTENT = [
  resolve(ROOT, 'packages/ui-docs-web/content/docs'),
  resolve(ROOT, 'packages/editor-docs-web/content/docs'),
];

const FENCE = /^\s*(```|~~~)[\s\S]*?^\s*\1/gm;
const LINK = /\]\((\/docs[^)\s]*)\)|href="(\/docs[^"]*)"/g;

/** The page `/docs<path>` serves, or `undefined` where no content folder holds one. */
function pageOf(pathname: string): string | undefined {
  const path = pathname.replace(/^\/docs\/?/, '').replace(/\/$/, '');
  return CONTENT.flatMap((dir) => [resolve(dir, `${path}.mdx`), resolve(dir, path, 'index.mdx')]).find((file) =>
    existsSync(file),
  );
}

/**
 * The ids the page's headings take, as the docs' heading plugin gives them: a `[#id]` the heading names, else its
 * text slugged as GitHub does, a repeated slug taking `-1`, `-2` and on.
 */
function headingIds(mdx: string): Set<string> {
  const seen = new Map<string, number>();
  const ids = new Set<string>();
  for (const [, heading = ''] of mdx.replace(FENCE, '').matchAll(/^\s*#{1,6}\s+(.+)$/gm)) {
    const custom = /\s*\[#([^\]]+)\]\s*$/.exec(heading);
    if (custom?.[1]) {
      ids.add(custom[1]);
      continue;
    }
    const base = heading
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[`*]/g, '')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
      .replace(/ /g, '-');
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    ids.add(count === 0 ? base : `${base}-${count}`);
  }
  return ids;
}

function mdxUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.mdx'))
    .map((path) => resolve(dir, path));
}

describe('the links between docs pages', () => {
  it('reach a page, and a heading on it where they name an anchor', () => {
    const broken = CONTENT.flatMap(mdxUnder).flatMap((source) =>
      [...readFileSync(source, 'utf8').replace(FENCE, '').matchAll(LINK)].flatMap(([, markdown, href]) => {
        const link = markdown ?? href ?? '';
        const [target = '', anchor] = link.split('#');
        const page = pageOf(target.split('?')[0] ?? '');
        if (page === undefined) return [`${relative(ROOT, source)}: ${link} has no page`];
        if (anchor !== undefined && !headingIds(readFileSync(page, 'utf8')).has(anchor)) {
          return [`${relative(ROOT, source)}: ${link} has no such heading`];
        }
        return [];
      }),
    );
    expect(broken).toEqual([]);
  });
});
