import { useEffect, type ReactNode } from 'react';
import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import type { BridgeCommandArgs } from '@/components/editor/web/editor/native/protocol';
import { AtSignIcon } from '../../icons/lucide/at-sign-icon';
import { BracesIcon } from '../../icons/lucide/braces-icon';
import { LinkIcon } from '../../icons/lucide/link-icon';
import { TimerIcon } from '../../icons/lucide/timer-icon';
import { editorWordsOf } from '../../lib/editor-words';
import { ItemTitle } from '../../ui/item';
import type { IconProps } from '../../ui/icon';
import type { EditorPanelsContentProps } from './editor-panels';
import { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList } from './editor-menu';

/**
 * The icon of each type of variable. The web draws a text, a timer, a link and a mail glyph; native-ui holds no text
 * or mail icon, so a string shows braces and an email an at sign.
 */
const VARIABLE_MENU_ICONS: Readonly<Record<VariableDeclaration['type'], IconProps['as']>> = {
  string: BracesIcon,
  duration: TimerIcon,
  url: LinkIcon,
  email: AtSignIcon,
};

/**
 * The menu of the declared variables an author inserts: those the content lists, in its order, each named by its
 * label or else its name, inserting the variable at the caret as it is pressed, in place of a `{{query}}` the author
 * typed. While it is drawn the content is asked for every declared variable, as when the toolbar opens it with no
 * `{{` typed. It says `emptyText`, or the host's words for no variable, while nothing matches.
 */
function VariableMenu({ bridge, messages, onDone, emptyText, label }: EditorPanelsContentProps): ReactNode {
  const { run } = bridge;
  useEffect(() => {
    run('setVariablePanel', { open: true } satisfies BridgeCommandArgs['setVariablePanel']);
    return () => run('setVariablePanel', { open: false } satisfies BridgeCommandArgs['setVariablePanel']);
  }, [run]);

  const words = editorWordsOf(messages);
  const variables = bridge.snapshot?.variables ?? [];
  const insert = (name: string) => {
    bridge.run('insertVariable', { name } satisfies BridgeCommandArgs['insertVariable']);
    onDone();
  };
  return (
    <EditorMenu>
      {variables.length === 0 ? (
        <EditorMenuEmpty>{emptyText ?? words.noVariables}</EditorMenuEmpty>
      ) : (
        <EditorMenuList aria-label={label ?? words.variable}>
          {variables.map(({ name, label: shown, type }) => (
            <EditorMenuItem
              key={name}
              value={name}
              icon={VARIABLE_MENU_ICONS[type]}
              aria-label={shown || name}
              onPress={() => insert(name)}
            >
              <ItemTitle>{shown || name}</ItemTitle>
            </EditorMenuItem>
          ))}
        </EditorMenuList>
      )}
    </EditorMenu>
  );
}

export { VariableMenu };
