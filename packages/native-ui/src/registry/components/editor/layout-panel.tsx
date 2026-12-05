import { useEffect, type ReactNode } from 'react';
import {
  ALIGNS,
  SECTION_BACKGROUNDS,
  SECTION_WIDTHS,
  SPACES,
  VALIGNS,
  type LayoutAlign,
  type LayoutSpace,
  type SectionBackground,
  type SectionWidth,
  type VAlign,
} from '@zeroxsolutions/editor-core/template/layout/index';
import type { BlockLayoutAtCaret, BlockLayoutKind } from '@/components/editor/web/editor/native/content-bridge';
import { SECTION_DEFAULTS } from '@/components/editor/web/editor/document/features/section/section-defaults';
import { COLUMN_RATIOS, type BridgeCommandArgs, type JSONValue } from '@/components/editor/web/editor/native/protocol';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { Button } from '../../ui/button';
import { ButtonGroup } from '../../ui/button-group';
import { FieldGroup, FieldLegend, FieldSet } from '../../ui/field';
import { Text } from '../../ui/text';
import { Toggle } from '../../ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group';

/**
 * The kinds a section can be inserted after: a block picked whole at the top of the document. A table, a section or
 * a columns block holds the caret below the top, where `insertSection` is refused.
 */
const LAYOUT_PANEL_SECTION_AFTER: readonly BlockLayoutKind[] = ['image', 'code'];

interface LayoutPanelProps {
  /** The editor whose block the selection is in. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** Called once an action that ends the panel's work has run. */
  onDone(): void;
}

/** What each part of the panel reads: the bridge, the block's layout, the words, and how a command runs. */
interface LayoutPanelPart {
  bridge: EditorBridge;
  layout: BlockLayoutAtCaret;
  words: ProfileEditorMessages;
  /**
   * Runs `name` with `args` on the block, then ends the panel's work where `done`: a final pick closes the panel,
   * a step the author takes again, as a lane added or a padding stepped, keeps it open.
   */
  run(name: string, args: Record<string, JSONValue> | undefined, done: boolean): void;
  /** Ends the panel's work with nothing run, as a press on the choice already made does. */
  done(): void;
}

/**
 * How the block the selection is in is laid out, as the content's snapshot names it, by the controls the web's
 * toolbar of its kind draws: an image's alignment and full width, a columns block's lanes, the weights they share its
 * width by and where their blocks sit, a table's full width and column widths, a section's background, padding and
 * width. Every block also takes its space before and after; an image or a code block picked whole at the top of the
 * document, a section inserted after it. Each choice is named in the host's words, the block's current one checked;
 * one the block does not take is disabled, which the content reads only while the panel is drawn. A pick that
 * settles the block closes the panel; adding or removing a lane, and stepping a padding or a space, keep it open for
 * the next step.
 */
function LayoutPanel({ bridge, messages, onDone }: LayoutPanelProps): ReactNode {
  const { run, snapshot } = bridge;
  useEffect(() => {
    run('setLayoutPanel', { open: true } satisfies BridgeCommandArgs['setLayoutPanel']);
    return () => run('setLayoutPanel', { open: false } satisfies BridgeCommandArgs['setLayoutPanel']);
  }, [run]);
  const layout = snapshot?.layout ?? null;
  if (layout === null) return null;
  const { kind } = layout;
  const part: LayoutPanelPart = {
    bridge,
    layout,
    words: editorWordsOf(messages),
    run: (name, args, done) => {
      bridge.run(name, args);
      if (done) onDone();
    },
    done: onDone,
  };
  return (
    <FieldGroup>
      {kind === 'image' && <LayoutPanelFrame {...part} />}
      {kind === 'columns' && <LayoutPanelColumns {...part} />}
      {kind === 'table' && <LayoutPanelTable {...part} />}
      {kind === 'section' && <LayoutPanelSection {...part} />}
      <LayoutPanelSpaces {...part} />
      {LAYOUT_PANEL_SECTION_AFTER.includes(kind) && (
        <Button
          variant="outline"
          disabled={!bridge.can('insertSection')}
          onPress={() => part.run('insertSection', undefined, true)}
        >
          <Text>{part.words.insertSection}</Text>
        </Button>
      )}
    </FieldGroup>
  );
}

interface LayoutPanelChoiceProps<Value extends string> {
  bridge: EditorBridge;
  /** The choice's name: its legend, which the set is announced by. */
  label: string;
  values: readonly Value[];
  /** The block's current value; none checks nothing. */
  value: Value | undefined;
  nameOf(value: Value): string;
  /** The `can` key of the snapshot that says whether `value` can be picked. */
  keyOf(value: Value): string;
  /** Called with the value picked; a press on the current value calls `onKept` instead. */
  onPick(value: Value): void;
  onKept?(): void;
}

/** One of the block's choices: a set of radios under a legend, each named, the current one checked. */
function LayoutPanelChoice<Value extends string>({
  bridge,
  label,
  values,
  value,
  nameOf,
  keyOf,
  onPick,
  onKept,
}: LayoutPanelChoiceProps<Value>): ReactNode {
  return (
    <FieldSet>
      <FieldLegend variant="label">{label}</FieldLegend>
      <ToggleGroup
        type="single"
        spacing={1}
        value={value}
        onValueChange={(picked) => (picked === undefined ? onKept?.() : onPick(picked as Value))}
        className="flex-wrap"
      >
        {values.map((option) => (
          <ToggleGroupItem
            key={option}
            value={option}
            size="sm"
            aria-label={nameOf(option)}
            disabled={!bridge.can(keyOf(option))}
          >
            <Text>{nameOf(option)}</Text>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  );
}

/** The toggle that bleeds a block to its container's edges, or takes the bleed back. */
function LayoutPanelFullWidth({ bridge, layout, words, run }: LayoutPanelPart): ReactNode {
  const full = layout.width === 'full';
  return (
    <Toggle
      variant="outline"
      aria-label={words.layout.fullWidth}
      pressed={full}
      disabled={!bridge.can(full ? 'setBlockLayout:width:none' : 'setBlockLayout:width:full')}
      onPressedChange={(next) =>
        run('setBlockLayout', { pos: layout.pos, layout: { width: next ? 'full' : null } }, true)
      }
    >
      <Text>{words.layout.fullWidth}</Text>
    </Toggle>
  );
}

/** A media block's place across its line, which reads as `start` while it sets none, and its full width. */
function LayoutPanelFrame(part: LayoutPanelPart): ReactNode {
  const { bridge, layout, words, run, done } = part;
  return (
    <>
      <LayoutPanelChoice<LayoutAlign>
        bridge={bridge}
        label={words.layout.align}
        values={ALIGNS}
        value={layout.align ?? 'start'}
        nameOf={(align) => words.layout.aligns[align]}
        keyOf={(align) => `setBlockLayout:align:${align}`}
        onPick={(align) => run('setBlockLayout', { pos: layout.pos, layout: { align } }, true)}
        onKept={done}
      />
      <LayoutPanelFullWidth {...part} />
    </>
  );
}

/** Each lane's share of its block's width, as a whole percent, in order. */
function sharesOf(ratio: readonly number[]): number[] {
  const total = ratio.reduce((sum, weight) => sum + weight, 0);
  return ratio.map((weight) => Math.round((weight / total) * 100));
}

/** Every lane weighed 1, for `lanes` lanes, as a lane added or removed leaves them. */
const evenRatio = (lanes: number): number[] => Array.from({ length: lanes }, () => 1);

/**
 * A columns block's lanes: one added at the end or the last one removed, the weights of as many lanes as it holds,
 * and where the lanes' blocks sit, which reads as `top` while it sets none.
 */
function LayoutPanelColumns({ bridge, layout, words, run, done }: LayoutPanelPart): ReactNode {
  const ratio = layout.columns?.ratio ?? [];
  const lanes = ratio.length;
  const ratios = COLUMN_RATIOS.filter((offered) => offered.length === lanes).map((offered) => offered.join(','));
  const current = ratio.join(',');
  const setLanes = (count: number) =>
    run('setColumnsLayout', { pos: layout.pos, lanes: count, ratio: evenRatio(count) }, false);
  return (
    <>
      <ButtonGroup aria-label={words.columnCount}>
        <Button
          variant="outline"
          disabled={!bridge.can(`setColumnsLayout:lanes:${lanes + 1}`)}
          onPress={() => setLanes(lanes + 1)}
        >
          <Text>{words.layout.addColumn}</Text>
        </Button>
        <Button
          variant="outline"
          disabled={!bridge.can(`setColumnsLayout:lanes:${lanes - 1}`)}
          onPress={() => setLanes(lanes - 1)}
        >
          <Text>{words.layout.removeColumn}</Text>
        </Button>
      </ButtonGroup>
      <LayoutPanelChoice<string>
        bridge={bridge}
        label={words.columnWidths}
        values={ratios}
        value={ratios.includes(current) ? current : undefined}
        nameOf={(weights) => words.layout.columnShares(sharesOf(weights.split(',').map(Number)))}
        keyOf={(weights) => `setColumnsLayout:ratio:${weights}`}
        onPick={(weights) => run('setColumnsLayout', { pos: layout.pos, ratio: weights.split(',').map(Number) }, true)}
        onKept={done}
      />
      <LayoutPanelChoice<VAlign>
        bridge={bridge}
        label={words.layout.verticalAlign}
        values={VALIGNS}
        value={layout.columns?.valign ?? 'top'}
        nameOf={(valign) => words.layout.valigns[valign]}
        keyOf={(valign) => `setColumnsLayout:valign:${valign}`}
        onPick={(valign) => run('setColumnsLayout', { pos: layout.pos, valign }, true)}
        onKept={done}
      />
    </>
  );
}

/** A table's full width, and its columns drawn at the widths their cells ask for again. */
function LayoutPanelTable(part: LayoutPanelPart): ReactNode {
  const { bridge, layout, words, run } = part;
  return (
    <>
      <LayoutPanelFullWidth {...part} />
      <Button
        variant="outline"
        disabled={!bridge.can('setTableLayout:reset')}
        onPress={() => run('setTableLayout', { pos: layout.pos, columnWidths: null }, true)}
      >
        <Text>{words.resetColumnWidths}</Text>
      </Button>
    </>
  );
}

/** A section's value as the document stores it: none for the value a section draws while it sets none. */
function storedOf<Key extends keyof typeof SECTION_DEFAULTS>(key: Key, value: string): string | null {
  return value === SECTION_DEFAULTS[key] ? null : value;
}

/** A section's background, its padding and its width, each read as its default while the section sets none. */
function LayoutPanelSection({ bridge, layout, words, run, done }: LayoutPanelPart): ReactNode {
  const section = layout.section ?? {};
  const set = (key: keyof typeof SECTION_DEFAULTS, value: string, done: boolean) =>
    run('setSectionLayout', { pos: layout.pos, layout: { [key]: storedOf(key, value) } }, done);
  return (
    <>
      <LayoutPanelChoice<SectionBackground>
        bridge={bridge}
        label={words.layout.sectionBackground}
        values={SECTION_BACKGROUNDS}
        value={section.background ?? SECTION_DEFAULTS.background}
        nameOf={(background) => (background === 'none' ? words.layout.noBackground : words.layout.colors[background])}
        keyOf={(background) => `setSectionLayout:background:${background}`}
        onPick={(background) => set('background', background, true)}
        onKept={done}
      />
      <LayoutPanelChoice<LayoutSpace>
        bridge={bridge}
        label={words.layout.sectionPadding}
        values={SPACES}
        value={section.padding ?? SECTION_DEFAULTS.padding}
        nameOf={(space) => words.layout.spaces[space]}
        keyOf={(space) => `setSectionLayout:padding:${space}`}
        onPick={(padding) => set('padding', padding, false)}
      />
      <LayoutPanelChoice<SectionWidth>
        bridge={bridge}
        label={words.layout.sectionWidth}
        values={SECTION_WIDTHS}
        value={section.width ?? SECTION_DEFAULTS.width}
        nameOf={(width) => words.layout.sectionWidths[width]}
        keyOf={(width) => `setSectionLayout:width:${width}`}
        onPick={(width) => set('width', width, true)}
        onKept={done}
      />
    </>
  );
}

/** The space before and after the block, which the author steps through with the panel open. */
function LayoutPanelSpaces({ bridge, layout, words, run }: LayoutPanelPart): ReactNode {
  return (
    <>
      {(['spaceBefore', 'spaceAfter'] as const).map((key) => (
        <LayoutPanelChoice<LayoutSpace>
          key={key}
          bridge={bridge}
          label={words.layout[key]}
          values={SPACES}
          value={layout[key]}
          nameOf={(space) => words.layout.spaces[space]}
          keyOf={(space) => `setBlockLayout:${key}:${space}`}
          onPick={(space) => run('setBlockLayout', { pos: layout.pos, layout: { [key]: space } }, false)}
        />
      ))}
    </>
  );
}

export { LayoutPanel };
export type { LayoutPanelProps };
