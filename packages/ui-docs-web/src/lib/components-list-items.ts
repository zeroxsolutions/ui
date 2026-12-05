import { DEFAULT_COMPONENT_BASE } from '@zeroxsolutions/ui/site/constants/component-bases';
import { kebabLabel, type RoleItem } from '@zeroxsolutions/ui/site/lib/role-groups';

import { componentRoute, docsPageRoute } from '../routes';
import { publishedItems, type PublishedItem } from './published-items';

/** Where an item's page sits: a block's under `blocks/`, an editor item's under `editor/`, a component's under its base. */
function itemPage(item: PublishedItem): string {
  if (item.type === 'registry:block') return docsPageRoute.build({ slug: `blocks/${item.name}` });
  if (item.category === 'editor') return docsPageRoute.build({ slug: `editor/${item.name}` });
  return componentRoute.build({ base: DEFAULT_COMPONENT_BASE, name: item.name });
}

/**
 * Every component and block the registry publishes as the components list shows it, in `registry.json`'s order.
 * `writtenDocsPage` answers `href`, a docs URL a route built, where the docs have a page there, and `undefined`
 * where none is written yet.
 */
export function componentsListItems(writtenDocsPage: (href: string) => string | undefined): RoleItem[] {
  return publishedItems.map((item) => ({
    ...item,
    category: kebabLabel(item.category),
    href: writtenDocsPage(itemPage(item)),
  }));
}
