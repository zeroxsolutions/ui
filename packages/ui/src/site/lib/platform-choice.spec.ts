import { describe, expect, it } from 'vitest';

import { currentPlatformChoice, platformChoiceHref } from './platform-choice';

describe('currentPlatformChoice', () => {
  it('takes a valid URL value over the remembered one, field by field', () => {
    const remembered = { platform: 'react-native', engine: 'uniwind' } as const;
    expect(currentPlatformChoice(new URLSearchParams('engine=nativewind'), remembered)).toEqual({
      platform: 'react-native',
      engine: 'nativewind',
    });
  });

  it('passes over a value outside the set', () => {
    const remembered = { platform: 'react', engine: 'nativewind' } as const;
    expect(currentPlatformChoice(new URLSearchParams('platform=ios&engine=tailwind'), remembered)).toEqual(remembered);
  });
});

describe('platformChoiceHref', () => {
  it('drops the defaults and the engine under React, keeping the other keys', () => {
    expect(platformChoiceHref('/docs/x', 'style=lyra', { platform: 'react-native', engine: 'uniwind' })).toBe(
      '/docs/x?style=lyra&platform=react-native&engine=uniwind',
    );
    expect(
      platformChoiceHref('/docs/x', 'platform=react-native&engine=uniwind', { platform: 'react', engine: 'uniwind' }),
    ).toBe('/docs/x');
  });
});
