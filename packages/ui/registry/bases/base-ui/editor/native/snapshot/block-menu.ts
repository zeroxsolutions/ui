import type { MenuItemSnapshot } from '../content-bridge';
import type { SnapshotProducer } from './snapshot-context';

/** The items the block menu offers; none until the content reports them. */
export const blockMenuOf: SnapshotProducer<readonly MenuItemSnapshot[]> = () => [];
