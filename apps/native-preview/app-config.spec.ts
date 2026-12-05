/**
 * @jest-environment node
 */
import { getConfig } from 'expo/config';

describe('the style a native run draws', () => {
  const previous = process.env.PREVIEW_STYLE;

  afterEach(() => {
    if (previous === undefined) delete process.env.PREVIEW_STYLE;
    else process.env.PREVIEW_STYLE = previous;
  });

  it('is PREVIEW_STYLE, in the config the app reads', () => {
    process.env.PREVIEW_STYLE = 'lyra';

    expect(getConfig(__dirname).exp.extra?.previewStyle).toBe('lyra');
  });

  it('throws when the config loads, on a style the native registries are not built in', () => {
    process.env.PREVIEW_STYLE = 'base-nova';

    expect(() => getConfig(__dirname)).toThrow('PREVIEW_STYLE is base-nova');
  });
});
