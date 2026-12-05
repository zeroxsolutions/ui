import { applyAddress, dropHostAddress, setAddressDraft, uploadAddress } from './host-addresses';
import { dropHostUpload, startUpload } from './host-uploads';
import type { BridgeCommandArgs, JSONValue } from './protocol';
import { dismissBlockMenuRequest, runBlockMenuItem } from './snapshot/block-menu';
import { setLayoutPanel } from './snapshot/layout';
import { insertPreset, setPresetQuery } from './snapshot/presets';
import { insertSlashItem, setSlashQuery } from './snapshot/slash-items';
import { insertVariable, setVariablePanel } from './snapshot/variables';
import type { SnapshotContext } from './snapshot/snapshot-context';
import { dismissSlashRequest } from './use-slash-requests';
import { dismissVariableRequest } from './use-variable-requests';

/** Runs one bridge command in the content and answers whether it applied. */
type BridgeCommand<Name extends keyof BridgeCommandArgs> = (
  context: SnapshotContext,
  args: BridgeCommandArgs[Name],
) => boolean;

/** Whether `args` is what `dismissRequest` takes, which the host sends as JSON the content cannot trust. */
function isDismissArgs(args: unknown): args is { type: string } {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return false;
  const keys = Object.keys(args);
  return keys.length === 1 && keys[0] === 'type' && typeof (args as { type: unknown }).type === 'string';
}

/**
 * Stops asking for the panel the host closed: a slash or a variable menu closes as Escape closes it, the block
 * menu's items leave the snapshot, and an upload or an address asked for is no longer answered. Answers false where the content
 * asks for no such panel, as once it has sent `slash-closed`, and for arguments other than `{ type: string }`.
 */
function dismissRequest({ editor }: SnapshotContext, args: unknown): boolean {
  if (!isDismissArgs(args)) return false;
  if (args.type === 'block-menu') return dismissBlockMenuRequest(editor);
  if (args.type === 'upload') return dropHostUpload(editor);
  if (args.type === 'address') return dropHostAddress(editor);
  if (args.type === 'variable') return dismissVariableRequest(editor);
  return args.type === 'slash' && dismissSlashRequest(editor);
}

/** The commands the content bridge runs before the editor's own, by the name the host sends. */
export const BRIDGE_COMMANDS: { [Name in keyof BridgeCommandArgs]: BridgeCommand<Name> } = {
  dismissRequest,
  setSlashQuery,
  insertSlashItem,
  runBlockMenuItem,
  setPresetQuery,
  insertPreset,
  setLayoutPanel,
  startUpload,
  setAddressDraft,
  applyAddress,
  uploadAddress,
  setVariablePanel,
  insertVariable,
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
