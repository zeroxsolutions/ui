import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  DEFAULT_UPLOAD_MESSAGES,
  UploadRefusedError,
  type EditorUploadOptions,
  type UploadMessages,
  type UploadSource,
} from './upload';
import { hostUploadingWords } from '../../native/host-uploads';
import type { HostUploadWords, NativeFile, PastedFile } from '../../native/protocol';

/** What a bridged upload tells the native host, by the id the editor's upload store gave the upload. */
export interface UploadBridgePort {
  /** Hands the host `source` to upload; a retry begins the same id again. */
  begin(id: number, source: UploadSource): void;
  /** The upload stopped in the content, as on a cancel or the block deleted; its answer is no longer read. */
  cancel(id: number): void;
}

/**
 * An upload the native host runs: an `EditorUpload` whose progress and settlement the host reports through the
 * content's handle. Their arguments cross the WebView as JSON the content cannot trust, so each answers false, and
 * changes nothing, for an id no upload in flight has or a value other than the one it takes.
 */
export interface BridgedUpload {
  (file: UploadSource, options: EditorUploadOptions): Promise<{ readonly url: string }>;
  /** Reports how much of the upload `id` is sent, a finite number the store clamps to 0..1. */
  progress(id: unknown, fraction: unknown): boolean;
  /** Settles the upload `id` with exactly `{ url }`, `{ error }`, or `{ refused }`, which offers no retry. */
  settled(id: unknown, result: unknown): boolean;
}

/** An upload in flight, as its promise is answered. */
interface BridgedCall {
  onProgress(fraction: number): void;
  resolve(result: { readonly url: string }): void;
  reject(reason: unknown): void;
}

/** Whether `value` is an object holding exactly the one key `key`, of a string. */
function isOnly(value: unknown, key: string): value is Record<string, string> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 1 && keys[0] === key && typeof (value as Record<string, unknown>)[key] === 'string';
}

/**
 * The upload a native host runs through `port`, for the content drawn in its WebView. The address it settles with
 * lands as the store lands any, so one that is not a web address, such as a `blob:` one, fails the upload.
 */
export function bridgedUpload(port: UploadBridgePort): BridgedUpload {
  const calls = new Map<number, BridgedCall>();
  const upload = (file: UploadSource, { id, signal, onProgress }: EditorUploadOptions) =>
    new Promise<{ readonly url: string }>((resolve, reject) => {
      if (signal.aborted) {
        reject(signal.reason);
        return;
      }
      calls.set(id, { onProgress, resolve, reject });
      signal.addEventListener(
        'abort',
        () => {
          calls.delete(id);
          port.cancel(id);
          reject(signal.reason);
        },
        { once: true },
      );
      port.begin(id, file);
    });
  const callOf = (id: unknown): BridgedCall | undefined =>
    typeof id === 'number' && Number.isSafeInteger(id) ? calls.get(id) : undefined;
  return Object.assign(upload, {
    progress: (id: unknown, fraction: unknown) => {
      const call = callOf(id);
      if (call === undefined || typeof fraction !== 'number' || !Number.isFinite(fraction)) return false;
      call.onProgress(fraction);
      return true;
    },
    settled: (id: unknown, result: unknown) => {
      const call = callOf(id);
      if (call === undefined) return false;
      if (isOnly(result, 'url')) call.resolve({ url: result.url });
      else if (isOnly(result, 'error')) call.reject(new Error(result.error));
      else if (isOnly(result, 'refused')) call.reject(new UploadRefusedError(result.refused));
      else return false;
      calls.delete(id as number);
      return true;
    },
  });
}

/** `bytes` in base64, read in slices so a large file does not overflow the call stack. */
function base64Of(bytes: Uint8Array): string {
  const SLICE = 0x8000;
  let binary = '';
  for (let at = 0; at < bytes.length; at += SLICE) {
    binary += String.fromCharCode(...bytes.subarray(at, at + SLICE));
  }
  return btoa(binary);
}

/**
 * `source` as it crosses to the native host, which takes JSON alone: a file the host's picker chose by its `uri`, and
 * a file pasted or dropped into the content by its bytes in base64, which the host writes to its cache.
 */
export async function uploadFileOf(source: UploadSource): Promise<NativeFile | PastedFile> {
  if (!(source instanceof File)) {
    return { uri: source.uri, name: source.name, mimeType: source.type, size: source.size };
  }
  const bytes = new Uint8Array(await source.arrayBuffer());
  return { name: source.name, mimeType: source.type, size: source.size, base64: base64Of(bytes) };
}

/** The mark `HostUploadWords.uploading` holds where the file's name goes. */
export const HOST_UPLOAD_FILE_NAME = '{name}';

/**
 * The upload words of `editor`'s content: the host's `words`, or else the English, with each upload in flight named
 * as the host named it when its picker chose the file. `editor` is read at each call, so a getter may be handed
 * before the editor is ready.
 */
export function hostUploadMessages(
  editor: IEditor | null | (() => IEditor | null),
  words?: HostUploadWords,
): UploadMessages {
  const base: UploadMessages =
    words === undefined
      ? DEFAULT_UPLOAD_MESSAGES
      : {
          ...words,
          uploading: (fileName) => words.uploading.split(HOST_UPLOAD_FILE_NAME).join(fileName),
          // The host names its own cap; a file over another one, which only a host's cap refuses, keeps the English.
          tooLarge: (maxBytes) => words.tooLarge ?? DEFAULT_UPLOAD_MESSAGES.tooLarge(maxBytes),
        };
  return {
    ...base,
    uploading: (fileName) => {
      const current = typeof editor === 'function' ? editor() : editor;
      return (current === null ? undefined : hostUploadingWords(current, fileName)) ?? base.uploading(fileName);
    },
  };
}
