// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { unpackHighlightLines } from './packed-lines';
import { rehypeDocsCode } from './rehype-docs-code';

interface Node {
  type: string;
  tagName?: string;
  name?: string;
  value?: string;
  properties?: Record<string, unknown>;
  attributes?: { type: string; name: string; value?: unknown }[];
  data?: { meta?: string };
  children?: Node[];
}

function fence(text: string, language: string, meta?: string): Node {
  return {
    type: 'element',
    tagName: 'pre',
    properties: {},
    children: [
      {
        type: 'element',
        tagName: 'code',
        properties: { className: [`language-${language}`] },
        data: meta ? { meta } : undefined,
        children: [{ type: 'text', value: `${text}\n` }],
      },
    ],
  };
}

function jsx(name: string, attributes: Record<string, string>): Node {
  return {
    type: 'mdxJsxFlowElement',
    name,
    attributes: Object.entries(attributes).map(([key, value]) => ({ type: 'mdxJsxAttribute', name: key, value })),
    children: [],
  };
}

function attribute(node: Node, name: string): unknown {
  return node.attributes?.find((item) => item.name === name)?.value;
}

async function run(...children: Node[]): Promise<void> {
  await rehypeDocsCode()({ type: 'root', children });
}

describe('rehypeDocsCode', () => {
  it("gives a fence's pre its title and its tokenized lines", async () => {
    const pre = fence('const a = 1', 'ts', 'title="a.ts"');

    await run(pre);

    expect(pre.properties?.title).toBe('a.ts');
    const [line] = unpackHighlightLines(String(pre.properties?.lines), 'const a = 1') ?? [];
    expect(line.map((token) => token.content).join('')).toBe('const a = 1');
    expect(line.some((token) => token.style)).toBe(true);
  });

  it('gives a ComponentSource the source of the file it names, its language and its lines', async () => {
    const source = jsx('ComponentSource', { name: 'status-indicator' });

    await run(source);

    expect(attribute(source, 'code')).toContain('function StatusIndicator');
    expect(attribute(source, 'language')).toBe('tsx');
    const code = String(attribute(source, 'code'));
    expect(
      unpackHighlightLines(String(attribute(source, 'lines')), code)?.map((line) =>
        line.map((token) => token.content).join(''),
      ),
    ).toEqual(code.split('\n'));
  });

  it("gives a NativePreview its demo's source from native-ui's examples, its language and its lines", async () => {
    const preview = jsx('NativePreview', { name: 'button-demo' });

    await run(preview);

    expect(attribute(preview, 'code')).toContain('function ButtonDemo');
    expect(attribute(preview, 'language')).toBe('tsx');
    const code = String(attribute(preview, 'code'));
    expect(
      unpackHighlightLines(String(attribute(preview, 'lines')), code)?.map((line) =>
        line.map((token) => token.content).join(''),
      ),
    ).toEqual(code.split('\n'));
  });

  it('fails the page on a NativePreview naming no native demo, a path outside the examples included', async () => {
    await expect(run(jsx('NativePreview', { name: 'no-such-demo' }))).rejects.toThrow(/no-such-demo/);
    await expect(run(jsx('NativePreview', { name: '../index' }))).rejects.toThrow(/\.\.\/index/);
  });

  it("gives a NativeDemoSource its demo's source and lines", async () => {
    const source = jsx('NativeDemoSource', { name: 'button-demo' });

    await run(source);

    expect(attribute(source, 'code')).toContain('function ButtonDemo');
    expect(attribute(source, 'language')).toBe('tsx');
    const code = String(attribute(source, 'code'));
    expect(
      unpackHighlightLines(String(attribute(source, 'lines')), code)?.map((line) =>
        line.map((token) => token.content).join(''),
      ),
    ).toEqual(code.split('\n'));
  });

  it('fails a NativeDemoSource naming no demo', async () => {
    await expect(run(jsx('NativeDemoSource', { name: 'no-such-demo' }))).rejects.toThrow(/no-such-demo/);
  });

  it('fails the page on a name the examples index lacks', async () => {
    await expect(run(jsx('ExamplePreview', { name: 'no-such-demo' }))).rejects.toThrow(/no-such-demo/);
  });
});
