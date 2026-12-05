import type { SnapshotProducer } from './snapshot-context';

/**
 * An SMS's body as the editor last reported it through `onChange`, or loaded it from a host's value; null in an
 * editor whose value is no body, and until the content reports one.
 */
export const smsBodyOf: SnapshotProducer<string | null> = ({ source }) => {
  const body = source.value();
  return typeof body === 'string' ? body : null;
};
