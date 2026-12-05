import type { ReactNode } from 'react';
import { COLOR_TOKENS, type ColorToken } from '@zeroxsolutions/editor-core/template/layout/index';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { FieldGroup, FieldLegend, FieldSet } from '../../ui/field';
import { Text } from '../../ui/text';
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group';

/** A palette the panel offers: the mark its tokens are reported under, the command that sets it, and its name. */
interface ColorPanelPaint {
  mark: 'textColor' | 'textBackground';
  command: 'setTextColor' | 'setTextBackground';
  label(words: ProfileEditorMessages): string;
}

/** The text's colour, then its background, as the web's colour menu lists them. */
const COLOR_PANEL_PAINTS: readonly ColorPanelPaint[] = [
  { mark: 'textColor', command: 'setTextColor', label: (words) => words.layout.textColor },
  { mark: 'textBackground', command: 'setTextBackground', label: (words) => words.layout.textBackground },
];

interface ColorPanelProps {
  /** The editor whose selection the panel colours. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** Called once the author's choice has run, which is also a press on the choice already made. */
  onDone?(): void;
}

/**
 * The colours of the selected text, its own and its background's: one choice per token of `COLOR_TOKENS`, named in
 * the host's words, the token the selection carries checked. `default`, named None, takes the colour away. A
 * swatch the selection cannot take is disabled.
 */
function ColorPanel({ bridge, messages, onDone }: ColorPanelProps): ReactNode {
  const words = editorWordsOf(messages);
  return (
    <FieldGroup>
      {COLOR_PANEL_PAINTS.map((paint) => (
        <ColorPanelSwatches key={paint.mark} bridge={bridge} paint={paint} words={words} onDone={onDone} />
      ))}
    </FieldGroup>
  );
}

interface ColorPanelSwatchesProps {
  bridge: EditorBridge;
  paint: ColorPanelPaint;
  words: ProfileEditorMessages;
  onDone?(): void;
}

/** One palette, the text's or the background's: a set of choices the legend names. */
function ColorPanelSwatches({ bridge, paint, words, onDone }: ColorPanelSwatchesProps): ReactNode {
  const label = paint.label(words);
  const current = COLOR_TOKENS.find((token) => bridge.isActive(`${paint.mark}:${token}`));
  const pick = (value: string | undefined) => {
    // Pressing the token already picked keeps it, as a radio does.
    if (value !== undefined) {
      const token = value as ColorToken;
      bridge.run(paint.command, { token: token === 'default' ? null : token });
    }
    onDone?.();
  };
  return (
    <FieldSet>
      <FieldLegend variant="label">{label}</FieldLegend>
      <ToggleGroup type="single" spacing={1} value={current} onValueChange={pick} className="flex-wrap">
        {COLOR_TOKENS.map((token) => (
          <ToggleGroupItem key={token} value={token} size="sm" disabled={!bridge.can(`${paint.mark}:${token}`)}>
            <Text>{token === 'default' ? words.noColor : words.layout.colors[token]}</Text>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  );
}

export { ColorPanel };
export type { ColorPanelProps };
