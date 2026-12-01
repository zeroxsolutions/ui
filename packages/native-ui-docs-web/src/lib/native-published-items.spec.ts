// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { scatteredRoles } from '@zeroxsolutions/ui/site/lib/role-groups.testing';

import { nativePublishedItems } from './native-published-items';

const { pages } = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../content/native/components/meta.json'), 'utf8'),
) as { pages: string[] };

describe('nativePublishedItems', () => {
  const items = nativePublishedItems('uniwind');

  it("lists every page of the sidebar but the index, in the sidebar's order", () => {
    expect(items.map((item) => item.name)).toEqual(pages.filter((page) => page !== 'index' && !page.startsWith('---')));
  });

  it('gives an item its section, its role and its page under the engine, and a primitive no role', () => {
    const item = (name: string) => items.find((listed) => listed.name === name);
    expect(item('detail-card')).toMatchObject({
      category: 'Display',
      role: 'card',
      href: '/native/components/uniwind/detail-card',
    });
    expect(item('card')).toMatchObject({ category: 'Display', role: '' });
  });
});

describe("the native components' sidebar", () => {
  it('keeps the items of one role together in each section', () => {
    const roles = new Map(nativePublishedItems('nativewind').map((item) => [item.name, item.role]));
    expect(scatteredRoles(pages, roles)).toEqual([]);
  });
});
