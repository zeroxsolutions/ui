import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { BridgeCommandArgs } from './protocol';
import type { SnapshotContext } from './snapshot/snapshot-context';

/** The file a host's picker chose, as `startUpload` carries it. */
type HostPickedFile = BridgeCommandArgs['startUpload']['file'];

/** Starts the upload a block asked its host for: answers why the file is refused, or null once it started. */
type HostUploadStart = (file: HostPickedFile) => string | null;

/** The upload each editor last asked its host for, until the host answers it or closes its panel. */
const asked = new WeakMap<IEditor, HostUploadStart>();

/** What each editor's uploads in flight are named in the host's words, by the file's name. */
const uploadingWords = new WeakMap<IEditor, Map<string, string>>();

/**
 * Holds `start` as the upload `editor` asks its host for, which the host's `startUpload` answers with the file its
 * picker chose. A later ask replaces it.
 */
export function holdHostUpload(editor: IEditor, start: HostUploadStart): void {
  asked.set(editor, start);
}

/** Drops the upload `editor` asked its host for, as the host closes its panel; answers whether one was held. */
export function dropHostUpload(editor: IEditor): boolean {
  return asked.delete(editor);
}

/** The progress's name the host gave the upload of the file `name` in `editor`, or undefined where it gave none. */
export function hostUploadingWords(editor: IEditor, name: string): string | undefined {
  return uploadingWords.get(editor)?.get(name);
}

const PICKED_FILE_KEYS = ['name', 'type', 'size', 'preview', 'uri'];

function isRecordOf(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((key) => own.includes(key));
}

/** Whether `args` is what `startUpload` takes, which the host sends as JSON the content cannot trust. */
function isStartUploadArgs(args: unknown): args is BridgeCommandArgs['startUpload'] {
  if (!isRecordOf(args, ['file', 'uploading']) || typeof args.uploading !== 'string') return false;
  const { file } = args;
  if (!isRecordOf(file, PICKED_FILE_KEYS)) return false;
  const { name, type, size, preview, uri } = file;
  return (
    typeof name === 'string' &&
    typeof type === 'string' &&
    typeof preview === 'string' &&
    typeof uri === 'string' &&
    typeof size === 'number' &&
    Number.isSafeInteger(size) &&
    size >= 0
  );
}

/**
 * The bridge command that answers the upload the content last asked its host for with the file the host's picker
 * chose, named `uploading` while it uploads. Answers false for arguments other than `startUpload`'s, where no upload
 * was asked for, and where the block refuses the file, as one over the host's cap.
 */
export function startUpload({ editor }: SnapshotContext, args: unknown): boolean {
  if (!isStartUploadArgs(args)) return false;
  const start = asked.get(editor);
  if (start === undefined) return false;
  asked.delete(editor);
  const { file, uploading } = args;
  let words = uploadingWords.get(editor);
  if (words === undefined) {
    words = new Map();
    uploadingWords.set(editor, words);
  }
  words.set(file.name, uploading);
  return start({ ...file }) === null;
}
