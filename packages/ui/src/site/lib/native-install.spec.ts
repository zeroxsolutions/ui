// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { nativeAddCommands } from './native-install';

describe('nativeAddCommands', () => {
  it('adds an item by its URL in the engine and the style', () => {
    expect(
      nativeAddCommands('status-indicator', {
        engine: 'uniwind',
        style: 'lyra',
        origin: 'https://ui.zeroxsolutions.com',
      }).url,
    ).toBe('pnpm dlx shadcn@latest add https://ui.zeroxsolutions.com/r/styles/uniwind-lyra/status-indicator.json');
  });
});
