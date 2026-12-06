import { DEFAULT_DOCS_STYLE, DOCS_STYLES } from '../constants/docs-styles';
import type { ComponentBase } from '../types/component-base';
import type { DocsStyle } from '../types/docs-style';
import type { NativeEngine } from '../types/native-engine';

/** The search param the style picker writes. */
export const STYLE_PARAM = 'style';

/** `value` where it names a style the site publishes; `undefined` for anything else, a different case included. */
export function parseStyle(value: string | null | undefined): DocsStyle | undefined {
  return DOCS_STYLES.find((style) => style === value);
}

/**
 * The style a page shows: the URL's, so a pasted link opens in the style it was copied in; else the one
 * the reader last chose; else the default. A value the site does not publish is passed over.
 */
export function currentStyle(fromUrl: string | null | undefined, remembered: string | null | undefined): DocsStyle {
  return parseStyle(fromUrl) ?? parseStyle(remembered) ?? DEFAULT_DOCS_STYLE;
}

/**
 * `pathname` with `search` and `style` written into it as `?style=`, or with `?style=` dropped where
 * `style` is the default, so a link in the default style carries no query for it.
 */
export function styleHref(pathname: string, search: string, style: DocsStyle): string {
  const params = new URLSearchParams(search);
  if (style === DEFAULT_DOCS_STYLE) params.delete(STYLE_PARAM);
  else params.set(STYLE_PARAM, style);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** Where a style is read: a native one under its engine, a web one under its base. */
export type RegistryStyleOf =
  | { platform: 'native'; engine: NativeEngine; style: DocsStyle }
  | { platform: 'web'; base: ComponentBase; style: DocsStyle };

/** The registry style an app names as `style` in `components.json`, and the CLI fills `{style}` from: `uniwind-nova`, `base-vega`. */
export function registryStyle(of: RegistryStyleOf): string {
  return of.platform === 'native' ? `${of.engine}-${of.style}` : `${of.base}-${of.style}`;
}
