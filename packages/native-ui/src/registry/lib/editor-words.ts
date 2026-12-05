import { DEFAULT_PROFILE_MESSAGES, type ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';

/**
 * The words an editor's native chrome draws: a host's `messages`, under the web's `ProfileEditorMessages` keys, over
 * the English. The layout's words and the block types are merged a level down, so a host naming one colour keeps
 * the English of the rest. The Document Editor takes no messages, so its chrome draws the English.
 */
function editorWordsOf(messages?: Partial<ProfileEditorMessages>): ProfileEditorMessages {
  if (messages === undefined) return DEFAULT_PROFILE_MESSAGES;
  return {
    ...DEFAULT_PROFILE_MESSAGES,
    ...messages,
    layout: { ...DEFAULT_PROFILE_MESSAGES.layout, ...messages.layout },
    blockTypes: { ...DEFAULT_PROFILE_MESSAGES.blockTypes, ...messages.blockTypes },
  };
}

export { editorWordsOf };
