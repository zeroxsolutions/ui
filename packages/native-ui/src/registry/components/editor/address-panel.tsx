import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { DEFAULT_UPLOAD_MESSAGES } from '@/components/editor/web/editor/document/uploads/upload';
import type { BridgeCommandArgs } from '@/components/editor/web/editor/native/protocol';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { Button } from '../../ui/button';
import { Field, FieldDescription, FieldError } from '../../ui/field';
import { Input } from '../../ui/input';
import { Text } from '../../ui/text';
import { useEditorPanelState } from './editor-panel';

interface AddressPanelProps {
  /** The editor whose `address` request the panel answers. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** Called once an address is applied, or the panel hands over to the upload panel; a refused one is not done. */
  onDone?(): void;
}

/**
 * The address a block holds in one of its slots, such as an image's or a link's, typed into one field with Apply,
 * as the content's `address` request asks. Each change is sent to the content, which checks it as the web's popover
 * does and reports what is wrong in its own words through the snapshot, so an address is refused here only by the
 * check the web runs. Where the slot takes an upload, Upload hands the request over to the upload panel. Ruling
 * (C1 I1 narrowing): it stands for the popover's Link tab alone; the popover's other fields, such as an image's alt
 * text, its remove control and its variable choices, are not drawn.
 */
function AddressPanel({ bridge, messages, onDone }: AddressPanelProps): ReactNode {
  const words = editorWordsOf(messages);
  const uploads = { ...DEFAULT_UPLOAD_MESSAGES, ...words.uploads };
  const request = bridge.request?.type === 'address' ? bridge.request : null;
  const initial = request?.value ?? '';
  const [typed, setTyped] = useEditorPanelState(
    `address-panel:${request?.pos ?? ''}:${request?.slot ?? ''}:${initial}`,
    initial,
  );
  const checked = bridge.snapshot?.address ?? null;
  // The content may still be checking an earlier keystroke, so its problems count only for the address typed now.
  const current = checked?.value === typed ? checked : null;
  const problems = current?.problems ?? [];
  const reason = checked?.disabledReason ?? null;

  // A panel kept open across a switch between a sheet and a popover tells the content what it holds again.
  useEffect(() => {
    bridge.run('setAddressDraft', { value: typed } satisfies BridgeCommandArgs['setAddressDraft']);
  }, [bridge.run, typed]);

  const apply = () => {
    if (current === null || typed.trim() === '' || reason !== null || problems.length > 0) return;
    bridge.run('applyAddress', { value: typed } satisfies BridgeCommandArgs['applyAddress']);
    onDone?.();
  };

  return (
    <>
      <Field invalid={problems.length > 0} disabled={reason !== null}>
        <Input
          aria-label={words.link}
          aria-invalid={problems.length > 0}
          value={typed}
          onChangeText={setTyped}
          onSubmitEditing={apply}
          placeholder={checked?.upload === true ? words.imageAddressPlaceholder : words.linkPlaceholder}
          editable={reason === null}
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
          autoFocus={reason === null}
        />
        {reason !== null && <FieldDescription>{reason}</FieldDescription>}
        {problems.length > 0 && <FieldError errors={problems.map((message) => ({ message }))} />}
      </Field>
      <View className="flex-row justify-end">
        {checked?.upload === true && reason === null && (
          <Button variant="ghost" size="sm" onPress={() => bridge.run('uploadAddress')}>
            <Text>{uploads.upload}</Text>
          </Button>
        )}
        <Button
          size="sm"
          disabled={current === null || typed.trim() === '' || reason !== null || problems.length > 0}
          onPress={apply}
        >
          <Text>{words.applyLink}</Text>
        </Button>
      </View>
    </>
  );
}

export { AddressPanel };
export type { AddressPanelProps };
