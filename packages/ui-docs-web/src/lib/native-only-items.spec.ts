// @vitest-environment node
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
});
