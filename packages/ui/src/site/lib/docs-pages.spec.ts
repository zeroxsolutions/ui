// @vitest-environment node
import type { Root } from 'fumadocs-core/page-tree';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';

import { docsPageGroups, docsPageSteps } from './docs-pages';

const tree: Root = {
  name: 'Docs',
  children: [
    { type: 'page', name: 'Introduction', url: '/docs' },
    {
      type: 'page',
      name: createElement('span', null, 'Install', createElement('b', null, 'ation')),
      url: '/docs/installation',
    },
    {
      type: 'folder',
      name: 'Components',
      children: [{ type: 'page', name: 'Button', url: '/docs/components/button' }],
    },
  ],
};

describe('docsPageGroups', () => {
  it("lists a tree's pages as plain text under their groups, the first without a name", () => {
    expect(docsPageGroups(tree)).toEqual([
      {
        name: undefined,
        pages: [
          { name: 'Introduction', url: '/docs' },
          { name: 'Installation', url: '/docs/installation' },
        ],
      },
      { name: 'Components', pages: [{ name: 'Button', url: '/docs/components/button' }] },
    ]);
  });
});

describe('docsPageSteps', () => {
  it('names the page before and the page after, across a folder', () => {
    expect(docsPageSteps(tree, '/docs/installation')).toEqual({
      previous: { name: 'Introduction', url: '/docs' },
      next: { name: 'Button', url: '/docs/components/button' },
    });
  });

  it('names no page before the first, and none after the last', () => {
    expect(docsPageSteps(tree, '/docs').previous).toBeUndefined();
    expect(docsPageSteps(tree, '/docs/components/button').next).toBeUndefined();
  });

  it('steps over a link to another site', () => {
    const linked: Root = {
      name: 'Docs',
      children: [
        { type: 'page', name: 'Button', url: '/docs/components/button' },
        { type: 'page', name: 'Badge', url: 'https://ui.shadcn.com/docs/components/base/badge' },
        { type: 'page', name: 'AI Provider Picker', url: '/docs/blocks/ai-provider-picker' },
      ],
    };

    expect(docsPageSteps(linked, '/docs/components/button').next?.name).toBe('AI Provider Picker');
  });
});
