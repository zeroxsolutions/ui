import { createDynamicRoute } from '@zeroxsolutions/routing';
import { defineSearch, oneOf } from '@zeroxsolutions/routing/search';

import { DEFAULT_DOCS_PLATFORM, DOCS_PLATFORMS } from '../constants/docs-platforms';
import { DEFAULT_DOCS_STYLE, DOCS_STYLES } from '../constants/docs-styles';
import { DEFAULT_NATIVE_ENGINE, NATIVE_ENGINES } from '../constants/native-engines';
import type { DocsPlatform } from '../types/docs-platform';
import type { DocsStyle } from '../types/docs-style';
import type { NativeEngine } from '../types/native-engine';
import { ENGINE_PARAM, PLATFORM_PARAM } from './platform-choice';
import { STYLE_PARAM } from './style-choice';

/**
 * The search params every docs page reads: the platform tab, the engine tab and the style, each written only
 * off its default. A page is addressed by its own path and query, because `build` writes these keys over the
 * address it is given and keeps every other key it carries.
 */
const docsPageSearch = defineSearch(
  createDynamicRoute<{ pathname: string; query: string }>('/{*path}', ({ pathname, query }) =>
    query ? `${pathname}?${query}` : pathname,
  ),
  {
    [PLATFORM_PARAM]: oneOf(DOCS_PLATFORMS, { default: DEFAULT_DOCS_PLATFORM, role: 'view' }),
    [ENGINE_PARAM]: oneOf(NATIVE_ENGINES, { default: DEFAULT_NATIVE_ENGINE, role: 'view' }),
    [STYLE_PARAM]: oneOf(DOCS_STYLES, { default: DEFAULT_DOCS_STYLE, role: 'view' }),
  },
);

/** What `docsPageHref` writes into a page's URL; a field left out keeps the URL's value. */
export interface DocsPageChanges {
  platform?: DocsPlatform;
  engine?: NativeEngine;
  style?: DocsStyle;
}

/**
 * `pathname` with `search` and `changes` written into it, every other key kept. A value at its default writes
 * no key, and the engine writes none unless the platform is React Native, since only that tab reads it. A
 * value in `search` the page does not offer, a different case included, is dropped.
 */
export function docsPageHref(pathname: string, search: string, changes: DocsPageChanges): string {
  const query = search.startsWith('?') ? search.slice(1) : search;
  const page = { pathname, query };
  const { state } = docsPageSearch.read(page, query);
  const platform = changes.platform ?? state.platform;
  return docsPageSearch.build(page, state, platform === 'react-native' ? changes : { ...changes, engine: null });
}
