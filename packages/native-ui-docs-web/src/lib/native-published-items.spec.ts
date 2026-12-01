// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { scatteredRoles } from '@zeroxsolutions/ui/site/lib/role-groups.testing';

import { NATIVE_ITEM_SUMMARIES } from '../constants/native-item-summaries';
import { nativePublishedItems } from './native-published-items';

const CONTENT = resolve(import.meta.dirname, '../../content/native/components');
const { pages } = JSON.parse(readFileSync(resolve(CONTENT, 'meta.json'), 'utf8')) as { pages: string[] };

describe('nativePublishedItems', () => {
  const items = nativePublishedItems('uniwind');

  it("lists every page of the sidebar but the index, in the sidebar's order", () => {
    expect(items.map((item) => item.name)).toEqual(pages.filter((page) => page !== 'index' && !page.startsWith('---')));
  });

  it("titles each item as its page's frontmatter does, which the sidebar reads", () => {
    const titleOf = (name: string): string | undefined =>
      /^title: (.*)$/m.exec(readFileSync(resolve(CONTENT, `${name}.mdx`), 'utf8'))?.[1];
    expect(items.map((item) => item.title)).toEqual(items.map((item) => titleOf(item.name)));
  });

  it('keeps a summary for no item the sidebar does not list', () => {
    const listed = new Set(items.map((item) => item.name));
    expect(Object.keys(NATIVE_ITEM_SUMMARIES).filter((name) => !listed.has(name))).toEqual([]);
  });

  it('gives an item its summary, its section, its role and its page under the engine, and a primitive no role', () => {
    const item = (name: string) => items.find((listed) => listed.name === name);
    expect(item('detail-card')).toMatchObject({
      description: 'The details of one thing, over titled sections.',
      category: 'Display',
      role: 'card',
      href: '/native/components/uniwind/detail-card',
    });
    expect(item('table')).toMatchObject({ category: 'Display', role: '' });
  });
});

describe("the native components' sidebar", () => {
  it('keeps the items of one role together in each section', () => {
    const roles = new Map(nativePublishedItems('nativewind').map((item) => [item.name, item.role]));
    expect(scatteredRoles(pages, roles)).toEqual([]);
  });
});
