// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { currentStyle, parseStyle, registryStyle, styleHref } from './style-choice';

describe('parseStyle', () => {
  it("takes a style the site publishes, and nothing else, as a URL's or a store's value", () => {
    expect(parseStyle('rhea')).toBe('rhea');
    expect(parseStyle('base-nova')).toBeUndefined();
    expect(parseStyle('Nova')).toBeUndefined();
    expect(parseStyle('')).toBeUndefined();
    expect(parseStyle(null)).toBeUndefined();
  });
});

describe('currentStyle', () => {
  it("shows a pasted link's style over the one the reader last chose", () => {
    expect(currentStyle('vega', 'rhea')).toBe('vega');
  });

  it("shows the reader's last choice where the URL names none", () => {
    expect(currentStyle(null, 'rhea')).toBe('rhea');
  });

  it('falls back past a style the site does not publish, to the last choice and then the default', () => {
    expect(currentStyle('base-vega', 'rhea')).toBe('rhea');
    expect(currentStyle('base-vega', 'nativewind-luma')).toBe('nova');
    expect(currentStyle(null, null)).toBe('nova');
  });
});

describe('styleHref', () => {
  it('writes a style other than the default as ?style=, keeping the rest of the query', () => {
    expect(styleHref('/docs/components/base/button', '', 'rhea')).toBe('/docs/components/base/button?style=rhea');
    expect(styleHref('/docs/installation', '?q=x', 'vega')).toBe('/docs/installation?q=x&style=vega');
  });

  it('writes no ?style= for the default, and drops one the URL had', () => {
    expect(styleHref('/docs', '', 'nova')).toBe('/docs');
    expect(styleHref('/docs', '?style=vega&q=x', 'nova')).toBe('/docs?q=x');
  });
});

describe('registryStyle', () => {
  it("names a native style after its engine, and a web style after the base, as components.json's style", () => {
    expect(registryStyle({ platform: 'native', engine: 'uniwind', style: 'nova' })).toBe('uniwind-nova');
    expect(registryStyle({ platform: 'web', base: 'base', style: 'vega' })).toBe('base-vega');
  });
});
