// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { docsPageHref } from './docs-page-search';

describe('docsPageHref', () => {
  it('writes a style other than the default as ?style=, keeping the rest of the query', () => {
    expect(docsPageHref('/docs/components/base/button', '', { style: 'rhea' })).toBe(
      '/docs/components/base/button?style=rhea',
    );
    expect(docsPageHref('/docs/installation', '?q=x', { style: 'vega' })).toBe('/docs/installation?style=vega&q=x');
  });

  it('writes no ?style= for the default, and drops one the URL had', () => {
    expect(docsPageHref('/docs', '', { style: 'nova' })).toBe('/docs');
    expect(docsPageHref('/docs', '?style=vega&q=x', { style: 'nova' })).toBe('/docs?q=x');
  });

  it('writes the platform and the engine off their defaults, keeping the style', () => {
    expect(docsPageHref('/docs/x', 'style=lyra', { platform: 'react-native', engine: 'uniwind' })).toBe(
      '/docs/x?platform=react-native&engine=uniwind&style=lyra',
    );
  });

  it('drops the engine under React, where no tab reads it', () => {
    expect(
      docsPageHref('/docs/x', 'platform=react-native&engine=uniwind', { platform: 'react', engine: 'uniwind' }),
    ).toBe('/docs/x');
    expect(docsPageHref('/docs/x', 'engine=uniwind', { style: 'vega' })).toBe('/docs/x?style=vega');
  });

  it("keeps a React Native page's engine when only the style changes", () => {
    expect(docsPageHref('/docs/x', 'platform=react-native&engine=uniwind', { style: 'vega' })).toBe(
      '/docs/x?platform=react-native&engine=uniwind&style=vega',
    );
  });

  it('drops a value the page does not offer, and reads a malformed query without throwing', () => {
    expect(docsPageHref('/docs/x', 'style=Vega&platform=ios', { engine: 'uniwind' })).toBe('/docs/x');
    const href = docsPageHref('/docs/x', '%', { style: 'vega' });
    expect(new URL(href, 'https://zui.invalid').searchParams.get('style')).toBe('vega');
  });
});
