// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { NATIVE_ENGINES } from './native-engines';
import { NATIVE_ENGINES as CONFIG_NATIVE_ENGINES } from './native-engines.config.mjs';

describe('native engines', () => {
  it('lists the same engines to the review server as to the app', () => {
    expect([...CONFIG_NATIVE_ENGINES]).toEqual([...NATIVE_ENGINES]);
  });
});
