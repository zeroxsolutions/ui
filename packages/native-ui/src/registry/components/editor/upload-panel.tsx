import { useState, type ReactNode } from 'react';
import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from 'expo-image-picker';
import {
  DEFAULT_UPLOAD_MESSAGES,
  uploadRefusal,
  type UploadLimits,
} from '@/components/editor/web/editor/document/uploads/upload';
import type { BridgeCommandArgs } from '@/components/editor/web/editor/native/protocol';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { Button } from '../../ui/button';
import { FieldError, FieldGroup } from '../../ui/field';
import { Text } from '../../ui/text';

/** The file a picker chose, as `startUpload` carries it. */
type UploadPanelPicked = BridgeCommandArgs['startUpload']['file'];

/**
 * The file a picker answered, read off its asset, and whether its size is known; null where the author cancelled
 * the picker.
 */
type UploadPanelChosen = { file: UploadPanelPicked; sized: boolean } | null;

/** What a picker's asset says of the file it chose, under either picker's own names. */
interface UploadPanelAsset {
  uri: string;
  fileName?: string | null;
  name?: string;
  mimeType?: string | null;
  fileSize?: number;
  size?: number;
}

/**
 * The size in bytes of the file at `uri` on the device, or undefined where no file is there to read, as at an
 * address the file system does not open.
 */
function uploadPanelSizeOnDevice(uri: string): number | undefined {
  try {
    const file = new File(uri);
    return file.exists ? file.size : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The file `asset` names, drawn from its own address while it uploads; a name or a type the picker left out is
 * guessed, and a size it left out is read from the file on the device, where it is there.
 */
function uploadPanelFileOf(asset: UploadPanelAsset): NonNullable<UploadPanelChosen> {
  const name = asset.fileName ?? asset.name ?? asset.uri.split('/').pop() ?? 'file';
  const onDevice = asset.fileSize ?? asset.size ?? uploadPanelSizeOnDevice(asset.uri);
  const file = {
    name,
    type: asset.mimeType ?? 'application/octet-stream',
    size: onDevice ?? 0,
    preview: asset.uri,
    uri: asset.uri,
  };
  return { file, sized: onDevice !== undefined };
}

/** The entries of an `accept` list. */
const acceptEntriesOf = (accept: string): string[] =>
  accept
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry !== '');

interface UploadPanelProps {
  /** The editor whose `upload` request the panel answers. */
  bridge: EditorBridge;
  /** The host's caps, which a chosen file is refused over before anything crosses to the content. */
  limits?: UploadLimits;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** Called once a chosen file starts uploading; a cancelled picker or a refused file is not done. */
  onDone?(): void;
}

/**
 * Where the file for the block's upload comes from, as the content's `upload` request asks: the camera and the
 * device's photo library, offered where the block takes an image or any file, and the device's files, picked by the
 * types the block takes. The chosen file goes to the content with `startUpload`, its progress named in the host's words,
 * and the bridge holds it as one the host may upload; a file of another type, over the host's `maxBytes`, or of a
 * size the device cannot read under a `maxBytes`, is refused here in the host's words and sends nothing. A refused
 * camera says the photo failed. Ruling (C1
 * I1 narrowing): it stands for the web's Upload tab alone, with no drop zone, since a phone drops no file on a
 * control; the Link tab is the address panel's.
 */
function UploadPanel({ bridge, limits = {}, messages, onDone }: UploadPanelProps): ReactNode {
  const words = { ...DEFAULT_UPLOAD_MESSAGES, ...editorWordsOf(messages).uploads };
  const request = bridge.request?.type === 'upload' ? bridge.request : null;
  const accept = request?.accept ?? '';
  const entries = acceptEntriesOf(accept);
  // A block that takes any file, as the file block does, takes a photo too.
  const takesImages = entries.length === 0 || entries.some((entry) => entry.startsWith('image/'));
  const [refusal, setRefusal] = useState<string | null>(null);

  const take = (chosen: UploadPanelChosen) => {
    if (chosen === null) return;
    const { file: picked } = chosen;
    // A file of unknown size could be over the cap, which then never refuses it.
    const refused =
      !chosen.sized && limits.maxBytes !== undefined ? words.failed : uploadRefusal(picked, accept, limits, words);
    setRefusal(refused);
    if (refused !== null) return;
    bridge.handedFiles.add(picked.uri);
    bridge.run('startUpload', {
      file: picked,
      uploading: words.uploading(picked.name),
    } satisfies BridgeCommandArgs['startUpload']);
    onDone?.();
  };
  const pick = (picker: () => Promise<UploadPanelChosen>) => {
    picker().then(take, () => setRefusal(words.failed));
  };

  const fromLibrary = async (): Promise<UploadPanelChosen> => {
    const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });
    return result.canceled ? null : uploadPanelFileOf(result.assets[0]);
  };
  const fromCamera = async (): Promise<UploadPanelChosen> => {
    const permission = await requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('The camera was refused');
    const result = await launchCameraAsync({ mediaTypes: ['images'] });
    return result.canceled ? null : uploadPanelFileOf(result.assets[0]);
  };
  const fromFiles = async (): Promise<UploadPanelChosen> => {
    // The document picker takes MIME types only, so a list naming an extension opens on every file.
    const types = entries.length > 0 && entries.every((entry) => entry.includes('/')) ? entries : '*/*';
    const result = await getDocumentAsync({ type: types, copyToCacheDirectory: true });
    return result.canceled ? null : uploadPanelFileOf(result.assets[0]);
  };

  return (
    <FieldGroup>
      {takesImages && (
        <>
          <Button variant="outline" onPress={() => pick(fromCamera)}>
            <Text>{words.takePhoto}</Text>
          </Button>
          <Button variant="outline" onPress={() => pick(fromLibrary)}>
            <Text>{words.choosePhoto}</Text>
          </Button>
        </>
      )}
      <Button variant="outline" onPress={() => pick(fromFiles)}>
        <Text>{words.chooseFile}</Text>
      </Button>
      {refusal !== null && <FieldError errors={[{ message: refusal }]} />}
    </FieldGroup>
  );
}

export { UploadPanel };
export type { UploadPanelProps };
