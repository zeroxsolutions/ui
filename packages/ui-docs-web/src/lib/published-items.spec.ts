// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { scatteredRoles } from '@zeroxsolutions/ui/site/lib/role-groups.testing';

import { publishedItems } from './published-items';

const { pages } = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../content/docs/components/base/meta.json'), 'utf8'),
) as { pages: string[] };

describe('publishedItems', () => {
  it("reads an item's kind and role off its categories, and no role for an editor feature", () => {
    const item = (name: string) => publishedItems.find((published) => published.name === name);
    expect(item('text-pager')).toMatchObject({ category: 'navigation', role: 'pager' });
    expect(item('editor-card')).toMatchObject({ category: 'editor', role: '' });
  });
});

describe("the components' sidebar", () => {
  it('keeps the items of one role together in each section', () => {
    expect(scatteredRoles(pages, new Map(publishedItems.map((item) => [item.name, item.role])))).toEqual([]);
  });
});
