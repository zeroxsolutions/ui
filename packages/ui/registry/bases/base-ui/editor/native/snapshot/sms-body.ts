import type { SnapshotProducer } from './snapshot-context';

/** An SMS's body as the editor last reported it; null until the content reports it. */
export const smsBodyOf: SnapshotProducer<string | null> = () => null;
