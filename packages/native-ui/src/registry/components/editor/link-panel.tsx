import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import { linkHref } from '@/components/editor/web/editor/document/features/link/link-href';
import { emailLinkProblems } from '@/components/editor/web/editor/profiles/email/email-link-problems';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { Button } from '../../ui/button';
import { Field, FieldDescription, FieldError, FieldLegend, FieldSet } from '../../ui/field';
import { Input } from '../../ui/input';
import { Text } from '../../ui/text';
import { useEditorPanelState } from './editor-panel';

interface LinkPanelProps {
  /** The editor whose selection the link goes on. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** The address of the link the panel opens on, which it starts with; null where the selection holds none. */
  href: string | null;
  /** An email's declared variables: an email's link may open with a declared `url` one. Default: none. */
  declarations?: readonly VariableDeclaration[];
  /** Called once a link is applied or removed; an address the panel refuses runs nothing and is not done. */
  onDone?(): void;
}

/**
 * The address of the link on the selection, typed into one field, with Apply and, over a text's link, Remove
 * link. An address the editor would not open is refused as it is typed, in the web editor's own words, and
 * applies nothing. Where the content's `link` request says why the address cannot change, the panel says so and
 * takes none. An email asks for the panel with a `link` request, and the panel takes an email's addresses and
 * answers with `applyLink`; the Document Editor's toolbar opens it with no request, and it takes the document's
 * addresses and runs `setLink` and `unsetLink`. The typed address is kept by the EditorPanel around it while it is
 * open, and starts again from `href` when the panel is retargeted.
 */
function LinkPanel({ bridge, messages, href, declarations = [], onDone }: LinkPanelProps): ReactNode {
  const words = editorWordsOf(messages);
  const request = bridge.request?.type === 'link' ? bridge.request : null;
  const email = request !== null;
  const target = request?.target === 'button' ? 'button' : 'text';
  const [typed, setTyped] = useEditorPanelState(`link-panel-href:${target}:${href ?? ''}`, href ?? '');
  const reason = request?.problems ?? null;

  const problemsOf = (address: string): string[] => {
    if (email) return emailLinkProblems(address, declarations, target, words);
    return address.trim() === '' || linkHref(address.trim()) !== null ? [] : [words.documentLinkInvalid];
  };
  const problems = problemsOf(typed);
  const urls = declarations.filter((declaration) => declaration.type === 'url');

  const apply = (address: string) => {
    const value = address.trim();
    if (value === '' || reason !== null || problemsOf(value).length > 0) return;
    bridge.run(email ? 'applyLink' : 'setLink', { href: value });
    onDone?.();
  };
  const remove = () => {
    if (email) bridge.run('applyLink', { href: null });
    else bridge.run('unsetLink');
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
          onSubmitEditing={() => apply(typed)}
          placeholder={email ? words.linkPlaceholder : words.documentLinkPlaceholder}
          editable={reason === null}
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
          autoFocus={reason === null}
        />
        {reason !== null && <FieldDescription>{reason}</FieldDescription>}
        {problems.length > 0 && <FieldError errors={problems.map((message) => ({ message }))} />}
      </Field>
      {urls.length > 0 && (
        <FieldSet>
          <FieldLegend variant="label">{words.linkVariables}</FieldLegend>
          <View className="flex-row flex-wrap">
            {urls.map((declaration) => (
              <Button
                key={declaration.name}
                variant="outline"
                size="sm"
                disabled={reason !== null}
                onPress={() => apply(`{{${declaration.name}}}`)}
              >
                <Text>{declaration.label ?? declaration.name}</Text>
              </Button>
            ))}
          </View>
        </FieldSet>
      )}
      <View className="flex-row justify-end">
        {href !== null && target === 'text' && reason === null && (
          <Button variant="ghost" size="sm" onPress={remove}>
            <Text>{words.removeLink}</Text>
          </Button>
        )}
        <Button
          size="sm"
          disabled={typed.trim() === '' || reason !== null || problems.length > 0}
          onPress={() => apply(typed)}
        >
          <Text>{words.applyLink}</Text>
        </Button>
      </View>
    </>
  );
}

export { LinkPanel };
export type { LinkPanelProps };
