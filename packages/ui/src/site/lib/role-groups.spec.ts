// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { kebabLabel, roleGroups, roleListMarkdown, type RoleItem } from './role-groups';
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
  it('lists a category the items with no sibling in it, then each role with its forms together', () => {
    const [display] = roleGroups([pressable, card, list, detail]);
    expect(display.items).toEqual([
      { item: card, elsewhere: [] },
      { item: list, elsewhere: [] },
    ]);
    expect(display.roles).toEqual([
      { role: 'card', heading: 'Card', items: [pressable, detail].map((item) => ({ item })), elsewhere: [] },
    ]);
  });

  it('names the siblings a role has in other categories, beside a lone form and under a group', () => {
    const [display, disclosure] = roleGroups([pressable, detail, collapsible]);
    expect(display.roles[0].elsewhere).toEqual([collapsible]);
    expect(disclosure.items).toEqual([{ item: collapsible, elsewhere: [pressable, detail] }]);
    expect(disclosure.roles).toEqual([]);
  });

  it('tells apart by their category the headings of a role that two of them hold several forms of', () => {
    const folded = item('folded-card', 'Disclosure', 'card');
    const headings = roleGroups([pressable, detail, collapsible, folded]).flatMap(({ roles }) =>
      roles.map(({ heading }) => heading),
    );
    expect(headings).toEqual(['Card (Display)', 'Card (Disclosure)']);
  });

  it('keeps apart the items that carry no role', () => {
    const [display] = roleGroups([card, item('table', 'Display', '')]);
    expect(display.items).toHaveLength(2);
    expect(display.roles).toEqual([]);
  });
});

describe('roleListMarkdown', () => {
  it('writes what the list draws: its headings, its links, its summaries and its siblings elsewhere', () => {
    const linked = [pressable, detail, collapsible, card].map((listed) => ({
      ...listed,
      description: `What ${listed.name} is.`,
      href: listed === card ? undefined : `/${listed.name}`,
    }));
    expect(roleListMarkdown(linked)).toBe(
      [
        '## Display',
        '',
        '- card: What card is.',
        '',
        '### Card',
        '',
        '- [pressable-card](/pressable-card): What pressable-card is.',
        '- [detail-card](/detail-card): What detail-card is.',
        '',
        'See also: [collapsible-card](/collapsible-card) (Disclosure)',
        '',
        '## Disclosure',
        '',
        '- [collapsible-card](/collapsible-card): What collapsible-card is. See also: [pressable-card](/pressable-card) (Display), [detail-card](/detail-card) (Display)',
        '',
      ].join('\n'),
    );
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
