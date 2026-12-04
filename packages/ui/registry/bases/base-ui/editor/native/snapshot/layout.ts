import type { BlockLayoutAtCaret } from '../content-bridge';
import type { SnapshotProducer } from './snapshot-context';

/** The layout of the block the caret is in; null until the content reports it. */
export const layoutOf: SnapshotProducer<BlockLayoutAtCaret | null> = () => null;
