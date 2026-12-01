import type { ComponentProps, ReactNode } from 'react';

import { RoleList } from '@zeroxsolutions/ui/site/components/data-display/role-list';
import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';

import { nativePublishedItems } from '../../lib/native-published-items';

interface NativeComponentsListProps extends Omit<ComponentProps<typeof RoleList>, 'items'> {
  /** The engine whose pages the items link to. */
  engine: NativeEngine;
}

/** Every native item the sidebar lists, under its section in the sidebar's order, the forms of one role together. */
function NativeComponentsList({ engine, ...props }: NativeComponentsListProps): ReactNode {
  return <RoleList data-slot="native-components-list" items={nativePublishedItems(engine)} {...props} />;
}

export { NativeComponentsList };
