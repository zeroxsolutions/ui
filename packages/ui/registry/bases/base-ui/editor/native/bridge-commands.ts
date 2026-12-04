import type { BridgeCommandArgs, JSONValue } from './protocol';
import { insertPreset, setPresetQuery } from './snapshot/presets';
import { insertSlashItem } from './snapshot/slash-items';
import type { SnapshotContext } from './snapshot/snapshot-context';

/** Runs one bridge command in the content and answers whether it applied. */
type BridgeCommand<Name extends keyof BridgeCommandArgs> = (
  context: SnapshotContext,
  args: BridgeCommandArgs[Name],
) => boolean;

/** Stops asking for the panel a request opened; false until the content keeps a request open to stop. */
function dismissRequest(_context: SnapshotContext, _args: BridgeCommandArgs['dismissRequest']): boolean {
  return false;
}

/** The commands the content bridge runs before the editor's own, by the name the host sends. */
export const BRIDGE_COMMANDS: { [Name in keyof BridgeCommandArgs]: BridgeCommand<Name> } = {
  dismissRequest,
  insertSlashItem,
  setPresetQuery,
  insertPreset,
};

/**
 * Runs the bridge command `name` with the arguments the host sent it, which are the ones `BridgeCommandArgs` names
 * for it. Answers whether it applied, or undefined where `name` is no bridge command, which the editor then runs.
 */
export function runBridgeCommand(
  context: SnapshotContext,
  name: string,
  args: JSONValue | undefined,
): boolean | undefined {
  if (!Object.hasOwn(BRIDGE_COMMANDS, name)) return undefined;
  const command: (context: SnapshotContext, args: never) => boolean = BRIDGE_COMMANDS[name as keyof BridgeCommandArgs];
  return command(context, args as never);
}
