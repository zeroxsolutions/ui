// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { kebabLabel, roleGroups, type RoleItem } from './role-groups';
import { scatteredRoles } from './role-groups.testing';

function item(name: string, category: string, role: string): RoleItem {
  return { name, title: name, description: '', category, role };
}

const card = item('card', 'Display', '');
const pressable = item('pressable-card', 'Display', 'card');
const list = item('list', 'Display', 'list');
const detail = item('detail-card', 'Display', 'card');
const collapsible = item('collapsible-card', 'Disclosure', 'card');

describe('roleGroups', () => {
  it('lists a category the items whose role no other shares, then each shared role with its items together', () => {
    const [display] = roleGroups([pressable, card, list, detail]);
    expect(display).toEqual({
      category: 'Display',
      items: [card, list],
      roles: [{ role: 'card', items: [pressable, detail], elsewhere: [] }],
    });
  });

  it('names the siblings a role has in other categories, in each of them', () => {
    const [display, disclosure] = roleGroups([pressable, detail, collapsible]);
    expect(display.roles[0].elsewhere).toEqual([collapsible]);
    expect(disclosure.roles).toEqual([{ role: 'card', items: [collapsible], elsewhere: [pressable, detail] }]);
  });

  it('keeps apart the items that carry no role', () => {
    const [display] = roleGroups([card, item('table', 'Display', '')]);
    expect(display.items).toHaveLength(2);
    expect(display.roles).toEqual([]);
  });
});

describe('kebabLabel', () => {
  it('spells a kebab word group as a heading', () => {
    expect(kebabLabel('table-of-contents')).toBe('Table of contents');
  });
});

describe('scatteredRoles', () => {
  const roles = new Map([
    ['text-pager', 'pager'],
    ['icon-pager', 'pager'],
    ['sidebar', 'sidebar'],
  ]);

  it('names a role that comes back under its separator after another item', () => {
    expect(scatteredRoles(['---Navigation---', 'text-pager', 'sidebar', 'icon-pager'], roles)).toEqual([
      'Navigation: pager',
    ]);
  });

  it('names a role an item of none stands between', () => {
    expect(scatteredRoles(['text-pager', 'button', 'icon-pager'], roles)).toEqual([': pager']);
  });

  it('names none that stands together or under two separators', () => {
    expect(scatteredRoles(['---A---', 'text-pager', 'icon-pager', 'sidebar', '---B---', 'icon-pager'], roles)).toEqual(
      [],
    );
  });
});
