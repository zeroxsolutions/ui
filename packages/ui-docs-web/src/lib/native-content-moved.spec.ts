// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { nativeUnits, pageText } from '../test/native-content';

const ROOT = resolve(import.meta.dirname, '../../../..');
const NATIVE_CONTENT = resolve(ROOT, 'packages/native-ui-docs-web/content/native');

/** Each moved native page, by its path under the native content, and the web page it moved to, from the repo root. */
const MOVED: Record<string, string> = {
  'components/status-indicator.mdx': 'packages/ui-docs-web/content/docs/components/base/status-indicator.mdx',
};

/** The sentences of a moved native page that no web page keeps, by the page's path, with the reason. */
const DROPPED: Record<string, { reason: string; sentences: readonly string[] }> = {};

/** The web page of an item the web registry lacks, whose page the native page alone fills. */
const webItems = new Set(
  (
    JSON.parse(readFileSync(resolve(ROOT, 'packages/ui/registry.json'), 'utf8')) as { items: { name: string }[] }
  ).items.map((item) => item.name),
);

function isNativeOnly(target: string): boolean {
  const name = /\/components\/base\/([^/]+)\.mdx$/.exec(target)?.[1];
  return name !== undefined && !webItems.has(name);
}

describe('the moved native content', () => {
  it('keeps every sentence of each moved native page', () => {
    const missing = Object.entries(MOVED).flatMap(([path, target]) => {
      const units = nativeUnits(readFileSync(resolve(NATIVE_CONTENT, path), 'utf8'), isNativeOnly(target));
      const dropped = DROPPED[path]?.sentences ?? [];
      const text = pageText(readFileSync(resolve(ROOT, target), 'utf8'));
      return [
        ...units.filter((unit) => !dropped.includes(unit) && !text.includes(unit)).map((unit) => `${path}: ${unit}`),
        ...dropped
          .filter((sentence) => !units.includes(sentence))
          .map((sentence) => `${path}: drops "${sentence}", which it does not say`),
      ];
    });
    expect(missing).toEqual([]);
  });
});
