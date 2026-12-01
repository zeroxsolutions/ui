import type { StructuredData } from 'fumadocs-core/mdx-plugins';

import { NATIVE_ITEM_SUMMARIES } from '../constants/native-item-summaries';

/**
 * A native page's text for the search index, with the line the components list shows of the item `name`: the list is
 * drawn from data, so no page's own text holds it. A page that is no item, or one with no line, is given back as it is.
 */
export function withItemSummary(page: StructuredData, name: string | undefined): StructuredData {
  const content = name === undefined ? undefined : NATIVE_ITEM_SUMMARIES[name];
  if (content === undefined) return page;
  return { ...page, contents: [...page.contents, { heading: undefined, content }] };
}
