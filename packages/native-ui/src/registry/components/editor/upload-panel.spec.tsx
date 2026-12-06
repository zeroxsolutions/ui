import { render, screen, userEvent } from '@testing-library/react-native';
import { getDocumentAsync, type DocumentPickerResult } from 'expo-document-picker';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerAsset,
  type ImagePickerResult,
} from 'expo-image-picker';
import { DEFAULT_UPLOAD_MESSAGES } from '@/components/editor/web/editor/document/uploads/upload';
import type { ChromeRequest } from '@/components/editor/web/editor/native/protocol';
import { fakeEditorBridge } from '../../lib/editor-bridge.testing';
import { UploadPanel } from './upload-panel';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
/** The files the app's file system holds, by address, with their size. */
const mockOnDisk = new Map<string, number>();
jest.mock('expo-file-system', () => ({
  File: jest
    .fn()
    .mockImplementation((uri: string) => ({ exists: mockOnDisk.has(uri), size: mockOnDisk.get(uri) ?? 0 })),
}));
const library = jest.mocked(launchImageLibraryAsync);
const camera = jest.mocked(launchCameraAsync);
const cameraPermission = jest.mocked(requestCameraPermissionsAsync);
const documents = jest.mocked(getDocumentAsync);

const PHOTO: ImagePickerAsset = {
  uri: 'file:///photos/cat.jpg',
  width: 640,
  height: 480,
  fileName: 'cat.jpg',
  mimeType: 'image/jpeg',
  fileSize: 2048,
};
const picked = (asset: ImagePickerAsset): ImagePickerResult => ({ canceled: false, assets: [asset] });
const CANCELLED: ImagePickerResult = { canceled: true, assets: null };

/** What the image block asks for as its Upload tab's Choose a file is pressed. */
const IMAGE_UPLOAD: ChromeRequest = {
  type: 'upload',
  pos: 7,
  slot: 'src',
  accept: 'image/*',
  rect: { x: 0, y: 0, width: 40, height: 20 },
};

/** The command the panel answers `PHOTO` with, the progress named `uploading`. */
const startPhoto = (uploading: string) => [
  'startUpload',
  {
    file: { name: 'cat.jpg', type: 'image/jpeg', size: 2048, preview: PHOTO.uri, uri: PHOTO.uri },
    uploading,
  },
];

describe('UploadPanel', () => {
  beforeEach(() => {
    library.mockReset();
    camera.mockReset();
    cameraPermission.mockReset();
    documents.mockReset();
    mockOnDisk.clear();
  });

  it('takes a photo from the library and hands it to the host as a native file', async () => {
    library.mockResolvedValue(picked(PHOTO));
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    const onDone = jest.fn();
    await render(<UploadPanel bridge={bridge} onDone={onDone} />);

    await user.press(screen.getByRole('button', { name: 'Choose a photo' }));

    expect(library).toHaveBeenCalledWith(expect.objectContaining({ mediaTypes: ['images'] }));
    expect(bridge.runs).toEqual([startPhoto('Uploading cat.jpg')]);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('offers the camera and the library for a block that takes any file', async () => {
    const bridge = fakeEditorBridge({ request: { ...IMAGE_UPLOAD, slot: 'href', accept: '' } });
    await render(<UploadPanel bridge={bridge} onDone={() => undefined} />);

    expect(screen.getByRole('button', { name: 'Take a photo' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeOnTheScreen();
  });

  it('a cancelled picker changes nothing', async () => {
    library.mockResolvedValue(CANCELLED);
    cameraPermission.mockResolvedValue({
      granted: true,
      status: 'granted' as never,
      expires: 'never',
      canAskAgain: true,
    });
    camera.mockResolvedValue(CANCELLED);
    documents.mockResolvedValue({ canceled: true, assets: null } satisfies DocumentPickerResult);
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    const onDone = jest.fn();
    await render(<UploadPanel bridge={bridge} onDone={onDone} />);

    await user.press(screen.getByRole('button', { name: 'Choose a photo' }));
    await user.press(screen.getByRole('button', { name: 'Take a photo' }));
    await user.press(screen.getByRole('button', { name: 'Choose a file' }));

    expect([library, camera, documents].map((picker) => picker.mock.calls.length)).toEqual([1, 1, 1]);
    expect(bridge.runs).toEqual([]);
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it("shows the host's uploading words for a native file", async () => {
    library.mockResolvedValue(picked(PHOTO));
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    const uploads = {
      ...DEFAULT_UPLOAD_MESSAGES,
      choosePhoto: 'Choisir une photo',
      uploading: (fileName: string) => `Envoi de ${fileName}`,
    };
    await render(<UploadPanel bridge={bridge} messages={{ uploads }} onDone={() => undefined} />);

    await user.press(screen.getByRole('button', { name: 'Choisir une photo' }));

    expect(bridge.runs).toEqual([startPhoto('Envoi de cat.jpg')]);
  });

  it("refuses a file over the host's cap in its words, and sends nothing", async () => {
    library.mockResolvedValue(picked(PHOTO));
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    const onDone = jest.fn();
    await render(<UploadPanel bridge={bridge} limits={{ maxBytes: 1024 }} onDone={onDone} />);

    await user.press(screen.getByRole('button', { name: 'Choose a photo' }));

    expect(await screen.findByText(DEFAULT_UPLOAD_MESSAGES.tooLarge(1024))).toBeOnTheScreen();
    expect(bridge.runs).toEqual([]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('offers files alone for a block that takes no image, picked by the types it takes', async () => {
    documents.mockResolvedValue({
      canceled: false,
      assets: [
        { uri: 'file:///docs/plan.pdf', name: 'plan.pdf', mimeType: 'application/pdf', size: 4096, lastModified: 0 },
      ],
    });
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: { ...IMAGE_UPLOAD, slot: 'href', accept: 'application/pdf' } });
    await render(<UploadPanel bridge={bridge} onDone={() => undefined} />);

    expect(screen.queryByRole('button', { name: 'Take a photo' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Choose a file' }));

    expect(documents).toHaveBeenCalledWith(expect.objectContaining({ type: ['application/pdf'] }));
    expect(bridge.runs).toEqual([
      [
        'startUpload',
        {
          file: {
            name: 'plan.pdf',
            type: 'application/pdf',
            size: 4096,
            preview: 'file:///docs/plan.pdf',
            uri: 'file:///docs/plan.pdf',
          },
          uploading: 'Uploading plan.pdf',
        },
      ],
    ]);
  });

  it('holds a photo it hands the content as a file the host may upload, and not one it refuses', async () => {
    library.mockResolvedValueOnce(picked(PHOTO));
    library.mockResolvedValueOnce(picked({ ...PHOTO, uri: 'file:///photos/big.jpg', fileSize: 4096 }));
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    await render(<UploadPanel bridge={bridge} limits={{ maxBytes: 3000 }} onDone={() => undefined} />);

    await user.press(screen.getByRole('button', { name: 'Choose a photo' }));
    await user.press(screen.getByRole('button', { name: 'Choose a photo' }));

    expect([...bridge.handedFiles]).toEqual([PHOTO.uri]);
  });

  it("reads a picked file's size from the device where the picker gives none, and refuses it over the cap", async () => {
    library.mockResolvedValue(picked({ ...PHOTO, fileSize: undefined }));
    mockOnDisk.set(PHOTO.uri, 4096);
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    await render(<UploadPanel bridge={bridge} limits={{ maxBytes: 1024 }} onDone={() => undefined} />);

    await user.press(screen.getByRole('button', { name: 'Choose a photo' }));

    expect(await screen.findByText(DEFAULT_UPLOAD_MESSAGES.tooLarge(1024))).toBeOnTheScreen();
    expect(bridge.runs).toEqual([]);
  });

  it('refuses a picked file whose size cannot be read where the host caps the size', async () => {
    library.mockResolvedValue(picked({ ...PHOTO, fileSize: undefined }));
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    await render(<UploadPanel bridge={bridge} limits={{ maxBytes: 1024 }} onDone={() => undefined} />);

    await user.press(screen.getByRole('button', { name: 'Choose a photo' }));

    expect(await screen.findByText(DEFAULT_UPLOAD_MESSAGES.failed)).toBeOnTheScreen();
    expect(bridge.runs).toEqual([]);
  });

  it('says the photo failed where the camera is refused', async () => {
    cameraPermission.mockResolvedValue({
      granted: false,
      status: 'denied' as never,
      expires: 'never',
      canAskAgain: false,
    });
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: IMAGE_UPLOAD });
    await render(<UploadPanel bridge={bridge} onDone={() => undefined} />);

    await user.press(screen.getByRole('button', { name: 'Take a photo' }));

    expect(await screen.findByText(DEFAULT_UPLOAD_MESSAGES.failed)).toBeOnTheScreen();
    expect(camera).not.toHaveBeenCalled();
  });
});
