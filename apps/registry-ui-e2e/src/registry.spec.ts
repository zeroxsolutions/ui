import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from './test/fixtures';

interface RegistryIndex {
  name: string;
  items: { name: string; categories?: string[] }[];
}

interface RegistryItem {
  name: string;
  categories?: string[];
  files?: { path: string; content?: string }[];
  registryDependencies?: string[];
}

/** Each item's kind and role as the package declares them, in one line by its name. */
const CATEGORIES = new Map(
  (
    JSON.parse(readFileSync(resolve(__dirname, '../../../packages/ui/registry.json'), 'utf8')) as RegistryIndex
  ).items.map((item) => [item.name, item.categories?.join()]),
);

/** Every base style zui publishes under, as the design names them. */
const BASE_STYLES = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'];

/** Every item of a style at once is more connections than the local worker takes: some end in `write EPIPE`. */
const READS_AT_ONCE = 16;

test('the registry serves every item it lists under each base style, each file with its content', async ({
  request,
}) => {
  // Every item under every style, fetched from a cold worker on a shared runner, outruns the default deadline.
  test.setTimeout(120_000);
  const problems: string[] = [];
  for (const style of BASE_STYLES) {
    const root = `/r/styles/base-${style}`;
    const index = await request.get(`${root}/registry.json`);
    expect(index.status(), `${root}/registry.json`).toBe(200);
    const registry = (await index.json()) as RegistryIndex;
    expect(registry.name).toBe('zui');
    expect(registry.items.length).toBeGreaterThan(0);

    // Every read takes its items from one queue, so each item is checked once.
    const queue = registry.items.map(({ name }) => name);
    const checkRest = async (): Promise<void> => {
      for (let name = queue.pop(); name !== undefined; name = queue.pop()) {
        const response = await request.get(`${root}/${name}.json`);
        if (response.status() !== 200) {
          problems.push(`${style}/${name}: ${response.status()}`);
          continue;
        }
        const item = (await response.json()) as RegistryItem;
        const categories = item.categories?.join();
        if (categories !== CATEGORIES.get(name)) problems.push(`${style}/${name}: categories ${categories}`);
        if (!item.files?.length) problems.push(`${style}/${name}: no files`);
        for (const file of item.files ?? []) {
          if (!file.content) problems.push(`${style}/${name}: ${file.path} has no content`);
          // A slot is the build's to replace with the style's classes; one left would style nothing.
          const slot = /\bcn-[a-z0-9-]+/.exec(file.content ?? '');
          if (slot) problems.push(`${style}/${name}: ${file.path} holds ${slot[0]}`);
        }
      }
    };
    await Promise.all(Array.from({ length: READS_AT_ONCE }, checkRest));
  }
  expect(problems).toEqual([]);
});

test('the old item and index paths redirect once to base-nova', async ({ request }) => {
  for (const [from, to] of [
    ['/r/status-indicator.json', '/r/styles/base-nova/status-indicator.json'],
    ['/r/registry.json', '/r/styles/base-nova/registry.json'],
  ]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(308);
    expect(new URL(response.headers()['location'], 'http://x').pathname).toBe(to);
  }
});
