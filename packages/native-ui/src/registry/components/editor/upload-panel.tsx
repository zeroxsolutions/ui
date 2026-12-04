import { useState, type ReactNode } from 'react';
import { getDocumentAsync } from 'expo-document-picker';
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

/** The file a picker answered, read off its asset; null where the author cancelled it. */
type UploadPanelPicked = BridgeCommandArgs['startUpload']['file'] | null;

/** What a picker's asset says of the file it chose, under either picker's own names. */
interface UploadPanelAsset {
  uri: string;
  fileName?: string | null;
  name?: string;
  mimeType?: string | null;
  fileSize?: number;
  size?: number;
}

/** The file `asset` names, drawn from its own address while it uploads; a field the picker left out is guessed. */
function uploadPanelFileOf(asset: UploadPanelAsset): NonNullable<UploadPanelPicked> {
  const name = asset.fileName ?? asset.name ?? asset.uri.split('/').pop() ?? 'file';
  return {
    name,
    type: asset.mimeType ?? 'application/octet-stream',
    size: asset.fileSize ?? asset.size ?? 0,
    preview: asset.uri,
    uri: asset.uri,
  };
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
 * types the block takes. The chosen file goes to the content with `startUpload`, its progress named in the host's words; a file
 * of another type, or over the host's `maxBytes`, is refused here in the host's words and sends nothing. Ruling (C1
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

  const take = (picked: UploadPanelPicked) => {
    if (picked === null) return;
    const refused = uploadRefusal(picked, accept, limits, words);
    setRefusal(refused);
    if (refused !== null) return;
    bridge.run('startUpload', {
      file: picked,
      uploading: words.uploading(picked.name),
    } satisfies BridgeCommandArgs['startUpload']);
    onDone?.();
  };
  const pick = (picker: () => Promise<UploadPanelPicked>) => {
    picker().then(take, () => setRefusal(words.failed));
  };

  const fromLibrary = async (): Promise<UploadPanelPicked> => {
    const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });
    return result.canceled ? null : uploadPanelFileOf(result.assets[0]);
  };
  const fromCamera = async (): Promise<UploadPanelPicked> => {
    const permission = await requestCameraPermissionsAsync();
    if (!permission.granted) return null;
    const result = await launchCameraAsync({ mediaTypes: ['images'] });
    return result.canceled ? null : uploadPanelFileOf(result.assets[0]);
  };
  const fromFiles = async (): Promise<UploadPanelPicked> => {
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
