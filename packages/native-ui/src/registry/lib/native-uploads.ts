/**
 * The native side of an editor's uploads: the host's `upload`, run for the content in a WebView, whose upload store
 * stays the one record of every upload. The content begins and cancels an upload by the store's id, and hears its
 * progress and its settlement through the port.
 */
import { useEffect, useRef, useState } from 'react';
import { File, Paths } from 'expo-file-system';
import type {
  EditorUploadOptions,
  UploadLimits,
  UploadMessages,
} from '@/components/editor/web/editor/document/uploads/upload';
import { HOST_UPLOAD_FILE_NAME } from '@/components/editor/web/editor/document/uploads/bridged-upload';
import type {
  HostUploadWords,
  NativeFile,
  PastedFile,
  UploadSettlement,
} from '@/components/editor/web/editor/native/protocol';
import type { EditorBridge, EditorContentProps } from './editor-bridge';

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

/** What the native side lets the content upload, which it checks before the host's upload is called. */
interface NativeUploadsGuard {
  /**
   * The addresses of the files the host's pickers handed the content. The content's WebView is not trusted, so a
   * file it names at any other address, such as one of the app's own, is never handed to the host's upload. An
   * address the content was handed but never began an upload of stays here for the editor's life.
   */
  handed: Set<string>;
  /** The host's cap in bytes, which a pasted file's bytes are checked against before they are written. */
  maxBytes?: number;
}

/** How many bytes `base64` decodes to. */
function decodedSizeOf(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/** `pasted` written to the app's cache under a name of its own, as the file the host's upload reads. */
function cachedFileOf(id: number, pasted: PastedFile): NativeFile {
  const cached = new File(Paths.cache, `upload-${id}-${Date.now()}-${pasted.name.replace(/[/\\]/g, '_')}`);
  cached.write(pasted.base64, { encoding: 'base64' });
  return { uri: cached.uri, name: pasted.name, mimeType: pasted.mimeType, size: decodedSizeOf(pasted.base64) };
}

/**
 * Runs `upload` for the content, telling it through `port` how each upload goes. A failure, the cache's included,
 * settles as `{ error }` with its message; a file `guard` refuses settles as `{ refused }`, which offers no retry,
 * before the host's upload is called. A handed file is forgotten once no upload of it is left that a retry could
 * begin again: on landing, or on the content's cancel.
 */
function createNativeUploads(upload: NativeUpload, port: UploadPort, guard: NativeUploadsGuard): NativeUploads {
  const running = new Map<number, AbortController>();
  // The handed address each upload begun from a picked file reads.
  const addresses = new Map<number, string>();

  const stop = (id: number) => {
    running.get(id)?.abort();
    running.delete(id);
  };
  const forget = (id: number) => {
    const address = addresses.get(id);
    addresses.delete(id);
    // Another upload of the same file keeps it for its own retry.
    if (address !== undefined && ![...addresses.values()].includes(address)) guard.handed.delete(address);
  };

  return {
    begin: (id, file) => {
      stop(id);
      if ('base64' in file) {
        if (guard.maxBytes !== undefined && decodedSizeOf(file.base64) > guard.maxBytes) {
          port.settled(id, { refused: 'The file is larger than the editor takes' });
          return;
        }
      } else if (guard.handed.has(file.uri)) {
        addresses.set(id, file.uri);
      } else {
        port.settled(id, { refused: 'The file was not chosen on this device' });
        return;
      }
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
            forget(id);
            port.settled(id, { url: typeof result?.url === 'string' ? result.url : '' });
          },
          (error: unknown) => {
            if (!current()) return;
            running.delete(id);
            port.settled(id, { error: error instanceof Error ? error.message : String(error) });
          },
        );
    },
    cancel: (id) => {
      stop(id);
      forget(id);
    },
  };
}

/** What an editor's root hands its content for the uploads the host runs, beside the bridge's own props. */
type NativeUploadContentProps = Required<Pick<EditorContentProps, 'onUploadBegin' | 'onUploadCancel'>> & {
  /** The bridge's ready call, which first stops every upload begun before the content reloaded. */
  onContentReady(): void;
};

/**
 * Runs the host's `upload` for `bridge`'s content: an upload the content begins is checked, as JSON it cannot trust,
 * against the files `bridge`'s pickers handed it and the cap of `limits`, read once, and run; its progress and settlement go back through the content's handle once the WebView proxy has its methods.
 * A reload of the content and an unmount stop every upload still running. The latest `upload` is the one called.
 */
function useNativeUploads(
  bridge: EditorBridge,
  upload: NativeUpload | undefined,
  limits: UploadLimits | undefined,
): NativeUploadContentProps {
  const hostUpload = useRef(upload);
  hostUpload.current = upload;
  // The uploads the content began and has not seen settle.
  const begun = useRef(new Set<number>());
  const [uploads] = useState(() =>
    createNativeUploads(
      (file, options) =>
        hostUpload.current?.(file, options) ?? Promise.reject(new Error('The editor was given no upload')),
      {
        progress: (id, fraction) => {
          const handle = bridge.contentRef.current;
          if (typeof handle?.uploadProgress === 'function') handle.uploadProgress(id, fraction);
        },
        settled: (id, result) => {
          begun.current.delete(id);
          const handle = bridge.contentRef.current;
          if (typeof handle?.uploadSettled === 'function') handle.uploadSettled(id, result);
        },
      },
      { handed: bridge.handedFiles, maxBytes: limits?.maxBytes },
    ),
  );
  const stop = () => {
    for (const id of begun.current) uploads.cancel(id);
    begun.current.clear();
  };
  useEffect(() => stop, []);
  return {
    onUploadBegin: (id, file) => {
      const checked = nativeUploadFileOf(file);
      if (!Number.isSafeInteger(id) || checked === null) return;
      begun.current.add(id);
      uploads.begin(id, checked);
    },
    onUploadCancel: (id) => {
      if (!Number.isSafeInteger(id)) return;
      begun.current.delete(id);
      uploads.cancel(id);
    },
    onContentReady: () => {
      // A reloaded content numbers its uploads from 1 again, so an answer to one begun before would reach another.
      stop();
      bridge.contentProps.onContentReady();
    },
  };
}

/**
 * `words` as they cross to the content, which draws the status of an upload it began itself, as a pasted file's:
 * `uploading` with the mark the content puts the file's name in, and `tooLarge` naming the host's `maxBytes`. A
 * host's `uploading` that changes the name it is given, rather than placing it, shows the mark changed.
 */
function hostUploadWordsOf(words: UploadMessages, limits: UploadLimits): HostUploadWords {
  const { uploading, tooLarge, ...strings } = words;
  return {
    ...strings,
    uploading: uploading(HOST_UPLOAD_FILE_NAME),
    tooLarge: limits.maxBytes === undefined ? null : tooLarge(limits.maxBytes),
  };
}

export { createNativeUploads, hostUploadWordsOf, nativeUploadFileOf, useNativeUploads };
export type {
  NativeFile,
  NativeUpload,
  NativeUploadContentProps,
  NativeUploads,
  NativeUploadsGuard,
  PastedFile,
  UploadPort,
};
