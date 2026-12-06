import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The name of every item the native registry publishes, read off the registry it is built from. */
export const registryItemNames: readonly string[] = (
  JSON.parse(readFileSync(resolve(__dirname, '../../../../packages/native-ui/registry.json'), 'utf8')) as {
    items: { name: string }[];
  }
).items.map(({ name }) => name);
