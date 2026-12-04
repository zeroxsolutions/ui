import type { EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import type { SnapshotProducer } from './snapshot-context';

/** An email's blocks as the editor last reported them; null until the content reports them. */
export const emailBlocksOf: SnapshotProducer<EditorEmailBlock[] | null> = () => null;
