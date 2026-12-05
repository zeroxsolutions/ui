// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { currentStyle, parseStyle, registryStyle, styleHref } from './style-choice';

describe('parseStyle', () => {
  it("takes a style the platform publishes, and nothing else, as a URL's or a store's value", () => {
    expect(parseStyle('web', 'rhea')).toBe('rhea');
    expect(parseStyle('web', 'base-nova')).toBeUndefined();
    expect(parseStyle('web', 'Nova')).toBeUndefined();
    expect(parseStyle('web', '')).toBeUndefined();
    expect(parseStyle('web', null)).toBeUndefined();
  });
});

describe('currentStyle', () => {
  it("shows a pasted link's style over the one the reader last chose", () => {
    expect(currentStyle('web', 'vega', 'rhea')).toBe('vega');
  });

  it("shows the reader's last choice where the URL names none", () => {
    expect(currentStyle('web', null, 'rhea')).toBe('rhea');
  });

  it('falls back past a style the platform does not publish, to the last choice and then the default', () => {
    expect(currentStyle('web', 'base-vega', 'rhea')).toBe('rhea');
    expect(currentStyle('web', 'base-vega', 'nativewind-luma')).toBe('nova');
    expect(currentStyle('web', null, null)).toBe('nova');
  });
});

describe('styleHref', () => {
  it('writes a style other than the default as ?style=, keeping the rest of the query', () => {
    expect(styleHref('/docs/components/base/button', '', 'web', 'rhea')).toBe(
      '/docs/components/base/button?style=rhea',
    );
    expect(styleHref('/docs/installation', '?q=x', 'web', 'vega')).toBe('/docs/installation?q=x&style=vega');
  });

  it('writes no ?style= for the default, and drops one the URL had', () => {
    expect(styleHref('/docs', '', 'web', 'nova')).toBe('/docs');
    expect(styleHref('/docs', '?style=vega&q=x', 'web', 'nova')).toBe('/docs?q=x');
  });
});

describe('registryStyle', () => {
  it("names a native style after its engine, and a web style after the base, as components.json's style", () => {
    expect(registryStyle({ platform: 'native', engine: 'uniwind', style: 'nova' })).toBe('uniwind-nova');
    expect(registryStyle({ platform: 'web', base: 'base', style: 'vega' })).toBe('base-vega');
  });
});
