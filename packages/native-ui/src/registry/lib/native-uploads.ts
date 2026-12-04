/**
 * The native side of an editor's uploads: the host's `upload`, run for the content in a WebView, whose upload store
 * stays the one record of every upload. The content begins and cancels an upload by the store's id, and hears its
 * progress and its settlement through the port.
 */
import { File, Paths } from 'expo-file-system';
import type { EditorUploadOptions } from '@/components/editor/web/editor/document/uploads/upload';
import type { NativeFile, PastedFile, UploadSettlement } from '@/components/editor/web/editor/native/protocol';

/**
 * The host's upload: stores `file`, which the app reads at its `uri`, where the host keeps files and answers the web
 * address it is read from. `options.signal` aborts as the author cancels, the block is deleted or the editor unmounts.
 */
type NativeUpload = (file: NativeFile, options: EditorUploadOptions) => Promise<{ url: string }>;

/** What the content hears of each upload, by its id. */
interface UploadPort {
  /** How much is sent, from 0 to 1. */
  progress(id: number, fraction: number): void;
  settled(id: number, result: UploadSettlement): void;
}

/** The uploads the content runs through its host. */
interface NativeUploads {
  /**
   * Uploads `file` as the upload `id`, a pasted one once its bytes are written to the app's cache; an upload already
   * running under `id`, as a retry's earlier try, stops first.
   */
  begin(id: number, file: NativeFile | PastedFile): void;
  /** Stops the upload `id`: its signal aborts, and nothing it reports later reaches the content. */
  cancel(id: number): void;
}

/** Whether `value` is an object of exactly `keys`, each a string but `size`, a whole number of bytes. */
function isFileOf(value: unknown, keys: readonly string[]): value is Record<string, string | number> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const own = Object.keys(value);
  if (own.length !== keys.length || !keys.every((key) => own.includes(key))) return false;
  const record = value as Record<string, unknown>;
  return keys.every((key) =>
    key === 'size'
      ? typeof record.size === 'number' && Number.isSafeInteger(record.size) && record.size >= 0
      : typeof record[key] === 'string',
  );
}

/**
 * `value` as the file an upload begins with, or null for anything else: the content sends it across the WebView as
 * JSON the native side cannot trust.
 */
function nativeUploadFileOf(value: unknown): NativeFile | PastedFile | null {
  if (isFileOf(value, ['uri', 'name', 'mimeType', 'size'])) return value as unknown as NativeFile;
  if (isFileOf(value, ['name', 'mimeType', 'size', 'base64'])) return value as unknown as PastedFile;
  return null;
}

/** `pasted` written to the app's cache under a name of its own, as the file the host's upload reads. */
function cachedFileOf(id: number, pasted: PastedFile): NativeFile {
  const cached = new File(Paths.cache, `upload-${id}-${Date.now()}-${pasted.name.replace(/[/\\]/g, '_')}`);
  cached.write(pasted.base64, { encoding: 'base64' });
  return { uri: cached.uri, name: pasted.name, mimeType: pasted.mimeType, size: pasted.size };
}

/**
 * Runs `upload` for the content, telling it through `port` how each upload goes. A failure, the cache's included,
 * settles as `{ error }` with its message.
 */
function createNativeUploads(upload: NativeUpload, port: UploadPort): NativeUploads {
  const running = new Map<number, AbortController>();

  const cancel = (id: number) => {
    running.get(id)?.abort();
    running.delete(id);
  };

  return {
    begin: (id, file) => {
      cancel(id);
      const controller = new AbortController();
      running.set(id, controller);
      const current = () => running.get(id) === controller;
      Promise.resolve()
        .then(() =>
          upload('base64' in file ? cachedFileOf(id, file) : file, {
            id,
            signal: controller.signal,
            onProgress: (fraction) => {
              if (current() && !Number.isNaN(fraction)) port.progress(id, Math.min(1, Math.max(0, fraction)));
            },
          }),
        )
        .then(
          (result) => {
            if (!current()) return;
            running.delete(id);
            port.settled(id, { url: typeof result?.url === 'string' ? result.url : '' });
          },
          (error: unknown) => {
            if (!current()) return;
            running.delete(id);
            port.settled(id, { error: error instanceof Error ? error.message : String(error) });
          },
        );
    },
    cancel,
  };
}

export { createNativeUploads, nativeUploadFileOf };
export type { NativeFile, NativeUpload, NativeUploads, PastedFile, UploadPort };
