import { File } from 'expo-file-system';
import type { EditorUploadOptions } from '@/components/editor/web/editor/document/uploads/upload';
import type { UploadSettlement } from '@/components/editor/web/editor/native/protocol';
import { createNativeUploads, type NativeFile, type NativeUpload } from './native-uploads';

/** The cache as the app's file system holds it: each file written there, by its name, with what it was written. */
const written: { uri: string; content: string; options: unknown }[] = [];

jest.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///cache/' } },
  File: jest.fn().mockImplementation((directory: { uri: string }, name: string) => {
    const uri = `${directory.uri}${name}`;
    return {
      uri,
      write: (content: string, options: unknown) => written.push({ uri, content, options }),
    };
  }),
}));

/** One call of the host's upload, which the spec answers by hand. */
interface HeldCall {
  file: NativeFile;
  options: EditorUploadOptions;
  resolve(result: { url: string }): void;
  reject(reason: unknown): void;
  /** How many files the cache held as the host was handed this one. */
  cachedBefore: number;
}

/** A host upload that waits until the spec answers it. */
function heldHostUpload(): { upload: NativeUpload; calls: HeldCall[] } {
  const calls: HeldCall[] = [];
  const upload: NativeUpload = (file, options) =>
    new Promise((resolve, reject) => {
      calls.push({ file, options, resolve, reject, cachedBefore: written.length });
    });
  return { upload, calls };
}

/** A port that records what the content is told. */
function recordingPort() {
  const progress: [number, number][] = [];
  const settled: [number, UploadSettlement][] = [];
  return {
    progress,
    settled,
    port: {
      progress: (id: number, fraction: number) => void progress.push([id, fraction]),
      settled: (id: number, result: UploadSettlement) => void settled.push([id, result]),
    },
  };
}

const PHOTO: NativeFile = { uri: 'file:///photos/cat.jpg', name: 'cat.jpg', mimeType: 'image/jpeg', size: 2048 };

/** What the host's pickers handed the content: the photo alone. */
const handedPhoto = () => ({ handed: new Set([PHOTO.uri]) });

/** Lets the promise callbacks already queued run. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('createNativeUploads', () => {
  beforeEach(() => {
    written.length = 0;
    jest.mocked(File).mockClear();
  });

  it("aborts the host's signal when the content cancels", async () => {
    const { upload, calls } = heldHostUpload();
    const uploads = createNativeUploads(upload, recordingPort().port, handedPhoto());

    uploads.begin(7, PHOTO);
    await settle();
    expect(calls).toHaveLength(1);
    expect(calls[0].options.signal.aborted).toBe(false);

    uploads.cancel(7);

    expect(calls[0].options.signal.aborted).toBe(true);
  });

  it('drops a settle that arrives after cancel', async () => {
    const { upload, calls } = heldHostUpload();
    const { port, progress, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());
    uploads.begin(7, PHOTO);
    await settle();

    uploads.cancel(7);
    calls[0].options.onProgress(0.5);
    calls[0].resolve({ url: 'https://cdn.test/cat.jpg' });
    await settle();

    expect(progress).toEqual([]);
    expect(settled).toEqual([]);
  });

  it('reports progress clamped to 0..1', async () => {
    const { upload, calls } = heldHostUpload();
    const { port, progress, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());
    uploads.begin(7, PHOTO);
    await settle();

    for (const fraction of [-1, 0.5, 2, Number.NaN]) calls[0].options.onProgress(fraction);
    calls[0].reject(new Error('offline'));
    await settle();

    expect(progress).toEqual([
      [7, 0],
      [7, 0.5],
      [7, 1],
    ]);
    expect(settled).toEqual([[7, { error: 'offline' }]]);
  });

  it('writes a pasted file to the cache before uploading it', async () => {
    const { upload, calls } = heldHostUpload();
    const { port, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());

    uploads.begin(3, { name: 'image.png', mimeType: 'image/png', size: 8, base64: 'iVBORw0KGgo=' });
    await settle();

    expect(written).toEqual([
      {
        uri: expect.stringMatching(/^file:\/\/\/cache\/.*image\.png$/),
        content: 'iVBORw0KGgo=',
        options: { encoding: 'base64' },
      },
    ]);
    expect(calls).toHaveLength(1);
    expect(calls[0].cachedBefore).toBe(1);
    expect(calls[0].file).toEqual({ uri: written[0].uri, name: 'image.png', mimeType: 'image/png', size: 8 });
    expect(calls[0].options.id).toBe(3);

    calls[0].resolve({ url: 'https://cdn.test/image.png' });
    await settle();
    expect(settled).toEqual([[3, { url: 'https://cdn.test/image.png' }]]);
  });

  it("hands the host a pasted file's decoded size, not the size the content claims", async () => {
    const { upload, calls } = heldHostUpload();
    const { port } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());

    // Eight bytes.
    uploads.begin(3, { name: 'image.png', mimeType: 'image/png', size: 1, base64: 'iVBORw0KGgo=' });
    await settle();

    expect(calls[0].file.size).toBe(8);
  });

  it('keeps a handed file for a retry of a second upload of it after the first lands', async () => {
    const { upload, calls } = heldHostUpload();
    const { port, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());
    uploads.begin(7, PHOTO);
    uploads.begin(8, PHOTO);
    await settle();
    calls[1].reject(new Error('offline'));
    calls[0].resolve({ url: 'https://cdn.test/cat.jpg' });
    await settle();

    uploads.begin(8, PHOTO);
    await settle();

    expect(calls).toHaveLength(3);
    expect(settled).toEqual([
      [8, { error: 'offline' }],
      [7, { url: 'https://cdn.test/cat.jpg' }],
    ]);
  });

  it('begins no host upload for a file no picker of the host handed the content', async () => {
    const { upload, calls } = heldHostUpload();
    const { port, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());

    uploads.begin(7, { uri: 'file:///app/Documents/db.sqlite', name: 'cat.jpg', mimeType: 'image/jpeg', size: 2048 });
    await settle();

    expect(calls).toEqual([]);
    expect(settled).toEqual([[7, { refused: expect.any(String) }]]);
  });

  it('takes a handed file again on a retry after a failure, and not once its upload has landed', async () => {
    const { upload, calls } = heldHostUpload();
    const { port, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());
    uploads.begin(7, PHOTO);
    await settle();
    calls[0].reject(new Error('offline'));
    await settle();

    uploads.begin(7, PHOTO);
    await settle();
    calls[1].resolve({ url: 'https://cdn.test/cat.jpg' });
    await settle();
    uploads.begin(8, PHOTO);
    await settle();

    expect(calls).toHaveLength(2);
    expect(settled).toEqual([
      [7, { error: 'offline' }],
      [7, { url: 'https://cdn.test/cat.jpg' }],
      [8, { refused: expect.any(String) }],
    ]);
  });

  it('forgets a handed file once the content cancels its upload', async () => {
    const { upload, calls } = heldHostUpload();
    const { port, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, handedPhoto());
    uploads.begin(7, PHOTO);
    await settle();

    uploads.cancel(7);
    uploads.begin(7, PHOTO);
    await settle();

    expect(calls).toHaveLength(1);
    expect(settled).toEqual([[7, { refused: expect.any(String) }]]);
  });

  it("refuses a pasted file whose bytes are over the host's maxBytes before writing it to the cache", async () => {
    const { upload, calls } = heldHostUpload();
    const { port, settled } = recordingPort();
    const uploads = createNativeUploads(upload, port, { handed: new Set(), maxBytes: 4 });

    // Eight bytes, whatever size the content claims for them.
    uploads.begin(3, { name: 'image.png', mimeType: 'image/png', size: 1, base64: 'iVBORw0KGgo=' });
    await settle();

    expect(written).toEqual([]);
    expect(calls).toEqual([]);
    expect(settled).toEqual([[3, { refused: expect.any(String) }]]);
  });
});
