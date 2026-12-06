import type { ComponentProps, ReactNode } from 'react';

import { RoleList } from '@zeroxsolutions/ui/site/components/data-display/role-list';

import { componentsListItems } from '../../lib/components-list-items';
import { nativeOnlyListItems } from '../../lib/native-only-items';

interface ComponentsListProps extends Omit<ComponentProps<typeof RoleList>, 'items'> {
  /** `href`, a docs URL a route built, where the docs have a page there; `undefined` where none is written yet. */
  writtenDocsPage(href: string): string | undefined;
}

/**
 * Every component and block the registry publishes, under its category in `registry.json`'s order, the forms of
 * one role together, then the native items the web registry lacks. An item with a docs page links to it; the rest
 * are listed by title until theirs is written.
 */
function ComponentsList({ writtenDocsPage, ...props }: ComponentsListProps): ReactNode {
  const items = [...componentsListItems(writtenDocsPage), ...nativeOnlyListItems(writtenDocsPage)];
  return <RoleList data-slot="components-list" items={items} {...props} />;
}

export { ComponentsList };
