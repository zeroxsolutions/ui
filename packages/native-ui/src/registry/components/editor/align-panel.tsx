import type { ReactNode } from 'react';
import { TEXT_ALIGNS, type TextAlign } from '@zeroxsolutions/editor-core/template/layout/index';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import { TextAlignCenterIcon } from '../../icons/lucide/text-align-center-icon';
import { TextAlignEndIcon } from '../../icons/lucide/text-align-end-icon';
import { TextAlignJustifyIcon } from '../../icons/lucide/text-align-justify-icon';
import { TextAlignStartIcon } from '../../icons/lucide/text-align-start-icon';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { Icon, type IconProps } from '../../ui/icon';
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group';

/** The icon each alignment draws, as the web's alignment control draws it. */
const ALIGN_PANEL_ICONS: Readonly<Record<TextAlign, IconProps['as']>> = {
  start: TextAlignStartIcon,
  center: TextAlignCenterIcon,
  end: TextAlignEndIcon,
  justify: TextAlignJustifyIcon,
};

interface AlignPanelProps {
  /** The editor whose lines at the caret the panel aligns. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** Called once the author's choice has run, which is also a press on the choice already made. */
  onDone?(): void;
}

/**
 * How the lines at the caret sit: one choice per alignment, named in the host's words, the current one checked. An
 * alignment the content cannot take, such as justify in an email, is disabled.
 */
function AlignPanel({ bridge, messages, onDone }: AlignPanelProps): ReactNode {
  const words = editorWordsOf(messages);
  const current = TEXT_ALIGNS.find((align) => bridge.isActive(`setTextAlign:${align}`));
  const pick = (value: string | undefined) => {
    // Pressing the alignment already picked keeps it, as a radio does.
    if (value !== undefined) bridge.run('setTextAlign', { align: value });
    onDone?.();
  };
  return (
    <ToggleGroup type="single" spacing={1} aria-label={words.layout.textAlign} value={current} onValueChange={pick}>
      {TEXT_ALIGNS.map((align) => (
        <ToggleGroupItem
          key={align}
          value={align}
          aria-label={words.layout.textAligns[align]}
          disabled={!bridge.can(`setTextAlign:${align}`)}
        >
          <Icon as={ALIGN_PANEL_ICONS[align]} />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export { AlignPanel };
export type { AlignPanelProps };
