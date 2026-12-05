import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { DocJSON, EditorFeature, IEditor, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import '../../../../../../test/nova-style.css';
import '../../styles.css';
import { pasteImage } from '../../../../../../test/uploads';
import { file } from '../features/file/index';
import { image } from '../features/image/index';
import { standardKit } from '../features/standard/index';
import { DocumentEditor } from '../react/document-editor';
import { DEFAULT_UPLOAD_MESSAGES, type HostFile, type UploadSource } from './upload';
import { bridgedUpload, hostUploadMessages, uploadFileOf, type BridgedUpload } from './bridged-upload';
import type { ChromeSource } from '../../native/chrome-source';
import { createContentBridge, type ContentBridge } from '../../native/content-bridge';
import type { BridgeCommandArgs, ChromeRequest } from '../../native/protocol';

const line = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] });

/** The photo a native picker chose, held by the app at its own address. */
const PICKED: HostFile = {
  name: 'plan.pdf',
  type: 'application/pdf',
  size: 2048,
  preview: 'file:///cache/plan.pdf',
  uri: 'file:///cache/plan.pdf',
};

interface Bridged {
  editor: IEditor;
  bridge: ContentBridge;
  upload: BridgedUpload;
  /** Each `begin` the content sent its host, in order. */
  begins: [number, UploadSource][];
  requests: ChromeRequest[];
}

/** Mounts a Document Editor whose chrome and uploads a host runs, with `features` built around its bridged upload. */
async function mountBridged(
  features: (upload: BridgedUpload, messages: () => typeof DEFAULT_UPLOAD_MESSAGES) => EditorFeature[],
  content: NodeJSON[],
): Promise<Bridged> {
  const begins: Bridged['begins'] = [];
  const requests: ChromeRequest[] = [];
  const upload = bridgedUpload({ begin: (id, source) => begins.push([id, source]), cancel: () => undefined });
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  await render(
    <div className="style-nova p-12">
      <DocumentEditor
        chrome="host"
        features={features(upload, () => hostUploadMessages(ready))}
        content={{ type: 'doc', content } satisfies DocJSON}
        onReady={(editor) => (ready = editor)}
        onChromeSource={(given) => (handed = given)}
        onChromeRequest={(request) => requests.push(request)}
      />
    </div>,
  );
  const [editor, source] = await vi.waitFor(() => {
    if (!ready || !handed) throw new Error('the editor is not ready');
    return [ready, handed] as const;
  });
  const bridge = createContentBridge(editor, { source, emit: () => undefined, frame: () => undefined });
  return { editor, bridge, upload, begins, requests };
}

const fileAttrs = (editor: IEditor) => editor.getJSON().content?.find((node) => node.type === 'file')?.attrs ?? {};
/** The file block's address; the document leaves an empty one out. */
const hrefOf = (editor: IEditor): unknown => fileAttrs(editor).href ?? '';

/** Presses the empty file block's Choose a file, then answers the panel the host opens with `picked`. */
async function pickInHost(bridged: Bridged, picked: HostFile = PICKED, uploading = `Envoi de ${picked.name}`) {
  await userEvent.click(page.getByRole('button', { name: 'Choose a file' }));
  await vi.waitFor(() => expect(bridged.requests.at(-1)?.type).toBe('upload'));
  const args: BridgeCommandArgs['startUpload'] = { file: { ...picked }, uploading };
  expect(bridged.bridge.run({ name: 'startUpload', args: { ...args } })).toBe(true);
  return vi.waitFor(() => {
    const begun = bridged.begins.at(-1);
    if (!begun) throw new Error('nothing began');
    return begun[0];
  });
}

const fileFeatures = (upload: BridgedUpload, messages: () => typeof DEFAULT_UPLOAD_MESSAGES) => [
  standardKit(),
  file({ upload, messages }),
];

describe('an upload the native host runs', () => {
  it('lands the url the native side settles, in one undo step', async () => {
    const bridged = await mountBridged(fileFeatures, [line('Notes'), { type: 'file' }]);

    const id = await pickInHost(bridged);

    expect(bridged.begins).toEqual([[id, PICKED]]);
    await expect.element(page.getByText('Envoi de plan.pdf')).toBeVisible();
    expect(bridged.upload.progress(id, 0.5)).toBe(true);
    await expect.element(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    expect(hrefOf(bridged.editor)).toBe('');

    expect(bridged.upload.settled(id, { url: 'https://cdn.test/plan.pdf' })).toBe(true);
    await vi.waitFor(() =>
      expect(fileAttrs(bridged.editor)).toMatchObject({
        href: 'https://cdn.test/plan.pdf',
        name: 'plan.pdf',
        size: 2048,
      }),
    );
    expect(bridged.editor.run('undo')).toBe(true);
    expect(hrefOf(bridged.editor)).toBe('');
  });

  it('refuses a settled blob: address', async () => {
    const bridged = await mountBridged(fileFeatures, [line('Notes'), { type: 'file' }]);
    const id = await pickInHost(bridged);

    bridged.upload.settled(id, { url: 'blob:https://app.test/3f1c' });

    await expect.element(page.getByRole('alert')).toHaveTextContent(DEFAULT_UPLOAD_MESSAGES.addressRefused);
    expect(page.getByRole('button', { name: 'Retry' }).query()).toBeNull();
    expect(JSON.stringify(bridged.editor.getJSON())).not.toMatch(/blob:/);
  });

  it('fails an upload the native side refuses with no Retry, which would be refused again', async () => {
    const bridged = await mountBridged(fileFeatures, [line('Notes'), { type: 'file' }]);
    const id = await pickInHost(bridged);

    expect(bridged.upload.settled(id, { refused: 'The file was not chosen on this device' })).toBe(true);

    await expect.element(page.getByRole('alert')).toHaveTextContent(DEFAULT_UPLOAD_MESSAGES.failed);
    expect(page.getByRole('button', { name: 'Retry' }).query()).toBeNull();
  });

  it('retry begins the same source again', async () => {
    const bridged = await mountBridged(fileFeatures, [line('Notes'), { type: 'file' }]);
    const id = await pickInHost(bridged);

    bridged.upload.settled(id, { error: 'offline' });
    await userEvent.click(page.getByRole('button', { name: 'Retry' }));

    await vi.waitFor(() =>
      expect(bridged.begins).toEqual([
        [id, PICKED],
        [id, PICKED],
      ]),
    );
    bridged.upload.settled(id, { url: 'https://cdn.test/plan.pdf' });
    await vi.waitFor(() => expect(fileAttrs(bridged.editor)).toMatchObject({ href: 'https://cdn.test/plan.pdf' }));
  });

  it('never crosses a pasted file over maxBytes, which the upload store refuses', async () => {
    const bridged = await mountBridged((upload) => [standardKit(), image({ upload, maxBytes: 16 })], [line('Notes')]);
    await userEvent.click(page.getByText('Notes'));

    await pasteImage();

    await expect.element(page.getByRole('alert')).toHaveTextContent(DEFAULT_UPLOAD_MESSAGES.tooLarge(16));
    expect(bridged.begins).toEqual([]);
  });

  it('crosses a pasted file under the cap as its bytes', async () => {
    const bridged = await mountBridged((upload) => [standardKit(), image({ upload })], [line('Notes')]);
    await userEvent.click(page.getByText('Notes'));

    await pasteImage();

    const [, pasted] = await vi.waitFor(() => {
      const begun = bridged.begins.at(-1);
      if (!begun) throw new Error('nothing began');
      return begun;
    });
    const crossing = await uploadFileOf(pasted);
    expect(crossing).toEqual({
      name: 'image.png',
      mimeType: 'image/png',
      size: pasted.size,
      base64: expect.stringMatching(/^iVBORw0KGgo/),
    });
  });

  it('refuses a malformed start, progress or settle from the host', async () => {
    const bridged = await mountBridged(fileFeatures, [line('Notes'), { type: 'file' }]);
    await userEvent.click(page.getByRole('button', { name: 'Choose a file' }));
    await vi.waitFor(() => expect(bridged.requests.at(-1)?.type).toBe('upload'));

    const start = (args: unknown) => bridged.bridge.run({ name: 'startUpload', args: args as never });
    expect(start({ file: { ...PICKED, size: '2048' }, uploading: 'x' })).toBe(false);
    expect(start({ file: { ...PICKED, extra: 1 }, uploading: 'x' })).toBe(false);
    expect(start({ file: { ...PICKED }, uploading: 'x', extra: 1 })).toBe(false);
    expect(start({ file: { ...PICKED } })).toBe(false);
    expect(bridged.begins).toEqual([]);
    expect(start({ file: { ...PICKED }, uploading: 'x' })).toBe(true);
    const id = await vi.waitFor(() => {
      const begun = bridged.begins.at(-1);
      if (!begun) throw new Error('nothing began');
      return begun[0];
    });

    expect(bridged.upload.settled(id, { url: 'https://cdn.test/a.pdf', extra: 1 })).toBe(false);
    expect(bridged.upload.settled(id, { url: 3 })).toBe(false);
    expect(bridged.upload.settled(String(id), { url: 'https://cdn.test/a.pdf' })).toBe(false);
    expect(bridged.upload.settled(id + 99, { url: 'https://cdn.test/a.pdf' })).toBe(false);
    expect(bridged.upload.progress(id, '0.5')).toBe(false);
    expect(bridged.upload.progress(id, Number.NaN)).toBe(false);
    expect(hrefOf(bridged.editor)).toBe('');
  });
});
