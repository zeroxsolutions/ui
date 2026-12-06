import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Registry } from 'shadcn/schema';

import { ROLES } from './roles';

const { items } = JSON.parse(readFileSync(join(__dirname, '../../registry.json'), 'utf8')) as Registry;
/** The composed items; a primitive is the `registry:ui` item its upstream publishes, and carries no category. */
const components = items.filter((item) => item.type === 'registry:component');

describe('the registry', () => {
  it('every component item carries a role from the list, second in categories', () => {
    expect(components.length).toBeGreaterThan(0);
    expect(
      components.flatMap(({ name, categories = [] }) =>
        categories.length === 2 && ROLES.includes(categories[1]) ? [] : [`${name}: ${categories.join()}`],
      ),
    ).toEqual([]);
  });

  it('gives no role to any other item', () => {
    const others = items.filter((item) => item.type !== 'registry:component');
    expect(others.filter(({ categories = [] }) => categories.length > 1).map((item) => item.name)).toEqual([]);
  });

  it('lists each role as a kebab word group some item carries', () => {
    const carried = new Set(components.map((item) => item.categories?.[1]));
    expect(ROLES.filter((role) => !/^[a-z]+(-[a-z]+)*$/.test(role) || !carried.has(role))).toEqual([]);
  });
});
