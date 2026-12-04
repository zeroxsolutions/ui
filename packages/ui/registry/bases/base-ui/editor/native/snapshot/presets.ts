import type { BridgeCommandArgs } from '../protocol';
import type { PresetSnapshot } from '../content-bridge';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/** The presets the editor offers at the caret; none until the content reports them. */
export const presetsOf: SnapshotProducer<readonly PresetSnapshot[]> = () => [];

/** Searches the presets by `query`; false until the content can. */
export function setPresetQuery(_context: SnapshotContext, _args: BridgeCommandArgs['setPresetQuery']): boolean {
  return false;
}

/** Inserts the preset `id` at `level` of the document; false until the content can. */
export function insertPreset(_context: SnapshotContext, _args: BridgeCommandArgs['insertPreset']): boolean {
  return false;
}
