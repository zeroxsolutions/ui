import type { BridgeCommandArgs } from '../protocol';
import type { MenuItemSnapshot } from '../content-bridge';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/** The items the slash menu offers at the caret; none until the content reports them. */
export const slashItemsOf: SnapshotProducer<readonly MenuItemSnapshot[]> = () => [];

/** Inserts the slash menu's item `id` in place of the `/query`; false until the content can. */
export function insertSlashItem(_context: SnapshotContext, _args: BridgeCommandArgs['insertSlashItem']): boolean {
  return false;
}
