import { describe, expect, it } from 'vitest';

import { currentPlatformChoice } from './platform-choice';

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
