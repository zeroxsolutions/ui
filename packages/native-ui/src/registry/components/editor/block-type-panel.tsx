import type { ReactNode } from 'react';
import type { JSONValue } from '@/components/editor/web/editor/native/protocol';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { Text } from '../../ui/text';
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group';

/** One kind of text the panel turns the block into: the `CHROME_COMMANDS` key of the command that does it. */
interface BlockTypePanelOption {
  id: string;
  key: string;
  name: string;
  args?: JSONValue;
  label(words: ProfileEditorMessages): string;
}

const PARAGRAPH: BlockTypePanelOption = {
  id: 'paragraph',
  key: 'setParagraph',
  name: 'setParagraph',
  label: (words) => words.blockTypes.paragraph,
};

/**
 * The kinds the panel offers after the paragraph, in its order: the paragraph styles, the headings, the lists and
 * the quote. A block of more than one, such as a lead paragraph in a list, is checked as the first that holds in
 * `BLOCK_TYPE_PANEL_PRECEDENCE`.
 */
const BLOCK_TYPE_PANEL_OPTIONS: readonly BlockTypePanelOption[] = [
  PARAGRAPH,
  {
    id: 'lead',
    key: 'setParagraphSize:lead',
    name: 'setParagraphSize',
    args: { size: 'lead' },
    label: (words) => words.layout.paragraphSizes.lead,
  },
  {
    id: 'small',
    key: 'setParagraphSize:small',
    name: 'setParagraphSize',
    args: { size: 'small' },
    label: (words) => words.layout.paragraphSizes.small,
  },
  ...([1, 2, 3] as const).map((level): BlockTypePanelOption => ({
    id: `heading${level}`,
    key: `toggleHeading:${level}`,
    name: 'toggleHeading',
    args: { level },
    label: (words) => words.blockTypes[`heading${level}`],
  })),
  {
    id: 'bulletList',
    key: 'toggleBulletList',
    name: 'toggleBulletList',
    label: (words) => words.blockTypes.bulletList,
  },
  {
    id: 'orderedList',
    key: 'toggleOrderedList',
    name: 'toggleOrderedList',
    label: (words) => words.blockTypes.orderedList,
  },
  { id: 'taskList', key: 'toggleTaskList', name: 'toggleTaskList', label: (words) => words.blockTypes.taskList },
  {
    id: 'blockquote',
    key: 'toggleBlockquote',
    name: 'toggleBlockquote',
    label: (words) => words.blockTypes.blockquote,
  },
];

/** The order a block's kind is read in: what wraps the block first, then the block itself, the paragraph last. */
const BLOCK_TYPE_PANEL_PRECEDENCE = [
  'bulletList',
  'orderedList',
  'taskList',
  'blockquote',
  'heading1',
  'heading2',
  'heading3',
  'lead',
  'small',
  'paragraph',
];

/** The option `id` names. */
const optionOf = (id: string): BlockTypePanelOption =>
  BLOCK_TYPE_PANEL_OPTIONS.find((option) => option.id === id) ?? PARAGRAPH;

interface BlockTypePanelProps {
  /** The editor whose block at the caret the panel turns. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** Called once the author's choice has run, which is also a press on the choice already made. */
  onDone?(): void;
}

/**
 * The kinds of text the block at the caret can become: the paragraph, Lead and Small, the headings, the lists and
 * the quote, named in the host's words, the block's own kind checked. A kind the content cannot run there, such
 * as Lead on a heading, is disabled. Text undoes what the block is: it takes a lead or a small paragraph back to a
 * plain one, and a list or a quote back to paragraphs.
 */
function BlockTypePanel({ bridge, messages, onDone }: BlockTypePanelProps): ReactNode {
  const words = editorWordsOf(messages);
  const current = BLOCK_TYPE_PANEL_PRECEDENCE.find((id) => bridge.isActive(optionOf(id).key));
  const undo = current === undefined ? PARAGRAPH : optionOf(current);
  // What Text runs: the toggle of the list or the quote around the block, a size back to none, else a paragraph.
  const plain: Omit<BlockTypePanelOption, 'id' | 'label'> =
    current === 'lead' || current === 'small'
      ? { key: undo.key, name: 'setParagraphSize', args: { size: null } }
      : ['bulletList', 'orderedList', 'taskList', 'blockquote'].includes(undo.id)
        ? undo
        : PARAGRAPH;
  const commandOf = (option: BlockTypePanelOption) => (option.id === 'paragraph' ? plain : option);

  const pick = (value: string | undefined) => {
    // Pressing the kind the block already is keeps it, as a radio does.
    if (value !== undefined) {
      const { name, args } = commandOf(optionOf(value));
      bridge.run(name, args);
    }
    onDone?.();
  };
  return (
    <ToggleGroup
      type="single"
      orientation="vertical"
      spacing={1}
      aria-label={words.blockType}
      value={current}
      onValueChange={pick}
    >
      {BLOCK_TYPE_PANEL_OPTIONS.map((option) => (
        <ToggleGroupItem key={option.id} value={option.id} disabled={!bridge.can(commandOf(option).key)}>
          <Text>{option.label(words)}</Text>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export { BlockTypePanel };
export type { BlockTypePanelProps };
