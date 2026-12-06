// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { NATIVE_ITEM_SUMMARIES } from '../constants/native-item-summaries';
import { nativeOnlyListItems } from './native-only-items';

describe('nativeOnlyListItems', () => {
  it('lists the 65 ports under Primitives and theme, text and icon under React Native foundations', () => {
    const items = nativeOnlyListItems((href) => href);
    const primitives = items.filter((item) => item.category === 'Primitives');
    const foundations = items.filter((item) => item.category === 'React Native foundations');

    expect(primitives).toHaveLength(65);
    expect(primitives.map((item) => item.name)).toEqual(primitives.map((item) => item.name).sort());
    expect(foundations.map((item) => item.name)).toEqual(['theme', 'text', 'icon']);
    expect(items).toHaveLength(68);
    expect(items.find((item) => item.name === 'button')).toEqual({
      name: 'button',
      title: 'Button',
      description: NATIVE_ITEM_SUMMARIES.button,
      category: 'Primitives',
      role: '',
      href: '/docs/components/base/button',
    });
  });

  it('throws for an item with no summary', () => {
    const { button: _button, ...summaries } = NATIVE_ITEM_SUMMARIES;

    expect(() => nativeOnlyListItems((href) => href, summaries)).toThrow(
      'nativeOnlyListItems: "button" has no summary',
    );
  });

  it("lists the same items in the sidebar's last two groups, in the same order", () => {
    const { pages } = JSON.parse(
      readFileSync(resolve(import.meta.dirname, '../../content/docs/components/base/meta.json'), 'utf8'),
    ) as { pages: string[] };
    const items = nativeOnlyListItems((href) => href);
    const groups = [...new Set(items.map((item) => item.category))];

    expect(pages.slice(pages.indexOf(`---${groups[0]}---`))).toEqual(
      groups.flatMap((group) => [
        `---${group}---`,
        ...items.filter((item) => item.category === group).map((item) => item.name),
      ]),
    );
  });
});
