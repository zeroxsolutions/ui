// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { nativeDemoSourceOf } from './rehype-docs-code';
import { remarkNativeDemoSource } from './remark-native-demo-source';

interface Node {
  type: string;
  name?: string;
  attributes?: { type: string; name: string; value?: unknown }[];
  children?: Node[];
}

function demoSource(name: string): Node {
  return {
    type: 'mdxJsxFlowElement',
    name: 'NativeDemoSource',
    attributes: [{ type: 'mdxJsxAttribute', name: 'name', value: name }],
    children: [],
  };
}

describe('remarkNativeDemoSource', () => {
  it("gives a NativeDemoSource its demo's source, so the page's Markdown carries it", async () => {
    const element = demoSource('button-demo');

    await remarkNativeDemoSource({ demoSource: nativeDemoSourceOf })({ type: 'root', children: [element] });

    const source = await readFile(
      resolve(import.meta.dirname, '../../../../native-ui/src/examples/button-demo.tsx'),
      'utf8',
    );
    expect(element.attributes).toContainEqual({ type: 'mdxJsxAttribute', name: 'code', value: source.trimEnd() });
  });

  it('fails the page on a NativeDemoSource naming no native demo', async () => {
    await expect(
      remarkNativeDemoSource({ demoSource: nativeDemoSourceOf })({
        type: 'root',
        children: [demoSource('no-such-demo')],
      }),
    ).rejects.toThrow(/no-such-demo/);
  });
});
