import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChromeHost } from './chrome-host';
import { holdHostUpload } from './host-uploads';
import type { BridgeCommandArgs, ContentRect } from './protocol';
import type { SnapshotContext } from './snapshot/snapshot-context';

/** The file a host's picker chose, as `startUpload` carries it. */
type HostAddressFile = BridgeCommandArgs['startUpload']['file'];

/** An address field of a block that a host's address panel edits in place of the web's popover. */
export interface HostAddressField {
  editor: IEditor;
  /** Which of the block's addresses it is, such as `src` or `href`. */
  slot: string;
  /** The address the block holds now. */
  value: string;
  /** The block's position now; undefined once it is gone. */
  position(): number | undefined;
  /** What is wrong with a trimmed address, each as a sentence in the editor's words; none where it applies. */
  problems(address: string): readonly string[];
  /** Writes a trimmed address the field took. */
  apply(address: string): void;
  /** Why the address cannot change, as in locked structure, or null. */
  disabledReason: string | null;
  /** The upload into the same address, which the panel offers beside the field; absent where the block takes none. */
  upload?: {
    accept: string;
    slot: string;
    /** Uploads the file the host's picker chose; answers why it is refused, or null once it started. */
    start(file: HostAddressFile): string | null;
  };
}

/** The address field a host's panel is open on, with the address typed into it so far. */
interface HeldAddress {
  field: HostAddressField;
  draft: string;
  /** Asks the host for a panel, as the field's request did. */
  request: NonNullable<ChromeHost['request']>;
  rect: ContentRect;
}

/** The address field each editor last asked its host to edit, until the host answers it or closes its panel. */
const held = new WeakMap<IEditor, HeldAddress>();

/** Who hears that an editor asked for an address panel, which the snapshot's `address` reads. */
const listeners = new WeakMap<IEditor, Set<() => void>>();

/** Calls `listener` each time `editor` asks its host for an address panel; answers the call that stops it. */
export function onHostAddressChange(editor: IEditor, listener: () => void): () => void {
  let set = listeners.get(editor);
  if (set === undefined) {
    set = new Set();
    listeners.set(editor, set);
  }
  set.add(listener);
  return () => set.delete(listener);
}

/**
 * Asks `host` to edit `field` in its own address panel, hanging from `trigger`, in place of the web's popover; the
 * panel answers with `setAddressDraft` and `applyAddress`. Answers false, asking nothing, where the editor draws its
 * own chrome or the block is gone.
 */
export function requestHostAddress(host: ChromeHost, trigger: Element, field: HostAddressField): boolean {
  if (host.chrome !== 'host' || host.request === undefined) return false;
  const pos = field.position();
  if (pos === undefined) return false;
  const { x, y, width, height } = trigger.getBoundingClientRect();
  const rect = { x, y, width, height };
  held.set(field.editor, { field, draft: field.value, request: host.request, rect });
  for (const listener of listeners.get(field.editor) ?? []) listener();
  host.request({ type: 'address', pos, slot: field.slot, value: field.value, rect });
  return true;
}

/** Drops the address field `editor` asked its host to edit, as the host closes its panel; answers whether one was held. */
export function dropHostAddress(editor: IEditor): boolean {
  return held.delete(editor);
}

/** What the host's address panel shows of the field it is open on. */
export interface AddressAtPanel {
  /** The address the problems are of: the one the panel last sent with `setAddressDraft`. */
  value: string;
  /** What is wrong with it, trimmed, in the editor's words; none for an empty one. */
  problems: readonly string[];
  /** Why the address cannot change, or null. */
  disabledReason: string | null;
  /** Whether the field takes an upload, which `uploadAddress` asks the host's upload panel for. */
  upload: boolean;
}

/** The address field the host's panel is open on, as the snapshot reports it; null while none is. */
export function addressOf({ editor }: SnapshotContext): AddressAtPanel | null {
  const open = held.get(editor);
  if (open === undefined) return null;
  const trimmed = open.draft.trim();
  return {
    value: open.draft,
    problems: trimmed === '' ? [] : [...open.field.problems(trimmed)],
    disabledReason: open.field.disabledReason,
    upload: open.field.upload !== undefined,
  };
}

/** Whether `args` is `{ value: string }`, which the host sends as JSON the content cannot trust. */
function isValueArgs(args: unknown): args is { value: string } {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return false;
  const keys = Object.keys(args);
  return keys.length === 1 && keys[0] === 'value' && typeof (args as { value: unknown }).value === 'string';
}

/**
 * The bridge command that records what the host's address panel holds, which the snapshot's `address` checks.
 * Answers false for arguments other than `{ value: string }`, and where no panel is open.
 */
export function setAddressDraft({ editor }: SnapshotContext, args: unknown): boolean {
  const open = held.get(editor);
  if (!isValueArgs(args) || open === undefined) return false;
  open.draft = args.value;
  return true;
}

/**
 * The bridge command that writes the host's address into the field its panel is open on, checked as the web's
 * popover checks a typed one, and closes the request. Answers false, writing nothing, for arguments other than
 * `{ value: string }`, where no panel is open, the address cannot change, or it is empty or has a problem.
 */
export function applyAddress({ editor }: SnapshotContext, args: unknown): boolean {
  const open = held.get(editor);
  if (!isValueArgs(args) || open === undefined) return false;
  const { field } = open;
  const address = args.value.trim();
  if (address === '' || field.disabledReason !== null || field.problems(address).length > 0) return false;
  held.delete(editor);
  field.apply(address);
  return true;
}

/**
 * The bridge command that turns the open address panel into the host's upload panel for the same address, as the
 * web popover's Upload tab does. Answers false for any arguments, where no panel is open, the field takes no upload,
 * or its address cannot change.
 */
export function uploadAddress({ editor }: SnapshotContext, args: unknown): boolean {
  const open = held.get(editor);
  if (args !== undefined && args !== null) return false;
  if (open?.field.upload === undefined || open.field.disabledReason !== null) return false;
  const pos = open.field.position();
  if (pos === undefined) return false;
  const { upload } = open.field;
  held.delete(editor);
  holdHostUpload(editor, (file) => upload.start(file));
  open.request({ type: 'upload', pos, slot: upload.slot, accept: upload.accept, rect: open.rect });
  return true;
}
