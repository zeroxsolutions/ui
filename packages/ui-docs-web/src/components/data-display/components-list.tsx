import type { ComponentProps, ReactNode } from 'react';

import { RoleList } from '@zeroxsolutions/ui/site/components/data-display/role-list';
import { DEFAULT_COMPONENT_BASE } from '@zeroxsolutions/ui/site/constants/component-bases';
import { kebabLabel } from '@zeroxsolutions/ui/site/lib/role-groups';

import { publishedItems, type PublishedItem } from '../../lib/published-items';
import { componentRoute, docsPageRoute } from '../../routes';

/** Where an item's page sits: a block's under `blocks/`, an editor item's under `editor/`, a component's under its base. */
function itemPage(item: PublishedItem): string {
  if (item.type === 'registry:block') return docsPageRoute.build({ slug: `blocks/${item.name}` });
  if (item.category === 'editor') return docsPageRoute.build({ slug: `editor/${item.name}` });
  return componentRoute.build({ base: DEFAULT_COMPONENT_BASE, name: item.name });
}

interface ComponentsListProps extends Omit<ComponentProps<typeof RoleList>, 'items'> {
  /** `href`, a docs URL a route built, where the docs have a page there; `undefined` where none is written yet. */
  writtenDocsPage(href: string): string | undefined;
}

/**
 * Every component and block the registry publishes, under its category in `registry.json`'s order, the forms of
 * one role together. An item with a docs page links to it; the rest are listed by title until theirs is written.
 */
function ComponentsList({ writtenDocsPage, ...props }: ComponentsListProps): ReactNode {
  const items = publishedItems.map((item) => ({
    ...item,
    category: kebabLabel(item.category),
    href: writtenDocsPage(itemPage(item)),
  }));
  return <RoleList data-slot="components-list" items={items} {...props} />;
}

export { ComponentsList };
