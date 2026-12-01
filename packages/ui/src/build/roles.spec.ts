// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { editorDocsSections } from '../site/constants/editor-docs-sections';
import { scatteredRoles } from '../site/lib/role-groups.testing';
import { BASE, type RegistryItem } from './registry-checks';
import { roleProblems, ROLES } from './roles';

const { items } = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../registry.json'), 'utf8')) as {
  items: RegistryItem[];
};

function itemOf(name: string, file: string, categories: string[]): RegistryItem {
  return {
    name,
    type: 'registry:component',
    categories,
    files: [{ path: `${BASE}/${file}`, type: 'registry:component' }],
  };
}

const pager = itemOf('text-pager', 'components/navigation/text-pager.tsx', ['navigation', 'pager']);
const feature = itemOf('editor-card', 'editor/document/features/card/index.ts', ['editor']);

describe('the registry', () => {
  it('every component item carries a role from the list, second in categories', () => {
    expect(roleProblems(items, ROLES)).toEqual([]);
  });

  it("keeps the items of one role together in each section of the editor docs' sidebar", () => {
    const roles = new Map(items.map((item) => [item.name, item.categories?.[1] ?? '']));
    const sections = editorDocsSections.flatMap(({ title, pages }) => [`---${title}---`, ...pages]);
    expect(scatteredRoles(sections, roles)).toEqual([]);
  });
});

describe('the roles', () => {
  const roleOf = (name: string): string | undefined => items.find((item) => item.name === name)?.categories?.[1];

  it.each([['command-menu', 'search-dialog']])('puts %s and %s, which a reader chooses between, in one', (a, b) => {
    expect(roleOf(a)).toBe(roleOf(b));
  });

  it.each([
    ['status-indicator', 'unsaved-indicator'],
    ['record-field-group', 'panel-field-group'],
  ])('keeps %s and %s, which a reader does not choose between, apart', (a, b) => {
    expect(roleOf(a)).not.toBe(roleOf(b));
  });
});

describe('roleProblems', () => {
  it('reports nothing for an item of a listed role and an editor feature of none', () => {
    expect(roleProblems([pager, feature], ['pager'])).toEqual([]);
  });

  it('reports an item with no role', () => {
    expect(roleProblems([pager, { ...pager, name: 'icon-pager', categories: ['navigation'] }], ['pager'])).toEqual([
      'icon-pager: categories should be a kind and a role',
    ]);
  });

  it('reports an item with a category after its role', () => {
    expect(
      roleProblems([pager, { ...pager, name: 'icon-pager', categories: ['navigation', 'pager', 'x'] }], ['pager']),
    ).toEqual(['icon-pager: categories should be a kind and a role']);
  });

  it('reports a block with no role', () => {
    const block = { ...itemOf('pricing', 'blocks/pricing.tsx', ['blocks']), type: 'registry:block' };
    expect(roleProblems([block], [])).toEqual(['pricing: categories should be a kind and a role']);
  });

  it('reports an editor with no role, whose first file is a component', () => {
    const editor = itemOf('math-editor', 'editor/math/react/math-editor.tsx', ['editor']);
    expect(roleProblems([editor], [])).toEqual(['math-editor: categories should be a kind and a role']);
  });

  it('reports a component with no role whose first file is an index.ts, in the components or of an editor', () => {
    expect(
      roleProblems(
        [
          itemOf('pager', 'components/navigation/index.ts', ['navigation']),
          itemOf('math-editor', 'editor/math/index.ts', ['editor']),
        ],
        [],
      ),
    ).toEqual(['pager: categories should be a kind and a role', 'math-editor: categories should be a kind and a role']);
  });

  it('reports a role on an editor feature whose first file is a component', () => {
    const drawn = itemOf('editor-card', 'editor/document/features/card/card.tsx', ['editor', 'card']);
    expect(roleProblems([drawn], [])).toEqual(['editor-card: should carry no role']);
  });

  it('reports a role the list lacks', () => {
    expect(roleProblems([pager], [])).toEqual(['text-pager: pager is no role of the list']);
  });

  it('reports a role on an item that is no component of its own', () => {
    const example = { ...pager, name: 'text-pager-demo', type: 'registry:example' };
    expect(roleProblems([pager, { ...feature, categories: ['editor', 'pager'] }, example], ['pager'])).toEqual([
      'editor-card: should carry no role',
      'text-pager-demo: should carry no role',
    ]);
  });

  it('reports a role of the list that no item carries, and one spelled another way', () => {
    expect(roleProblems([pager], ['pager', 'Side Bar'])).toEqual([
      'Side Bar: is no kebab word group',
      'Side Bar: is the role of no item',
    ]);
  });
});
