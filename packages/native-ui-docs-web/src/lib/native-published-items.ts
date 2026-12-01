import registry from '@zeroxsolutions/native-ui/registry.json';
import type { RoleItem } from '@zeroxsolutions/ui/site/lib/role-groups';
import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';

import meta from '../../content/native/components/meta.json';
import { NATIVE_ITEM_SUMMARIES } from '../constants/native-item-summaries';
import { nativeComponentRoute } from '../routes';

/** A `pages` entry that opens a section, its name captured. */
const SEPARATOR = /^---(.*)---$/;

/** A `registry.json` item, as far as the list reads it; a primitive carries no categories. */
interface NativeItem {
  name: string;
  title: string;
  categories?: string[];
}

/**
 * Every native item the components' sidebar lists, in its order and under its section, with its page under `engine`.
 * A primitive whose name is a role some component carries is the plain form of that role; any other has none. Throws
 * for a listed page that is no item of the native registry or has no summary. A server module: a client component
 * that imported it would ship the whole registry to the browser.
 */
export function nativePublishedItems(engine: NativeEngine): RoleItem[] {
  const published = new Map(registry.items.map((item: NativeItem) => [item.name, item]));
  const roles = new Set(registry.items.flatMap((item: NativeItem) => item.categories?.slice(1) ?? []));
  let category = '';
  return meta.pages.flatMap((page) => {
    const separator = SEPARATOR.exec(page);
    if (separator) category = separator[1];
    if (separator || page === 'index') return [];
    const item = published.get(page);
    if (!item) throw new Error(`nativePublishedItems: the sidebar lists "${page}", which the registry does not`);
    const { name, title, categories } = item;
    const description = NATIVE_ITEM_SUMMARIES[name];
    if (description === undefined) throw new Error(`nativePublishedItems: "${name}" has no summary`);
    return [
      {
        name,
        title,
        description,
        category,
        role: categories?.[1] ?? (roles.has(name) ? name : ''),
        href: nativeComponentRoute.build({ engine, name }),
      },
    ];
  });
}
