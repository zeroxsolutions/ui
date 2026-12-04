import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import type { SnapshotProducer } from './snapshot-context';

/** The variables the profile declares; none until the content reports them. */
export const variablesOf: SnapshotProducer<readonly VariableDeclaration[]> = () => [];
