import type { ProfileProblem } from '@zeroxsolutions/editor-core/profiles/index';
import type { SnapshotProducer } from './snapshot-context';

/** The profile's problems as last read; none until the content reports them. */
export const problemsOf: SnapshotProducer<readonly ProfileProblem[]> = () => [];
