import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  ALIGNS,
  SECTION_BACKGROUNDS,
  SECTION_WIDTHS,
  SPACES,
  VALIGNS,
} from '@zeroxsolutions/editor-core/template/layout/index';
import type { Editor } from '@zeroxsolutions/editor-core/document/advanced';
import type { BlockLayoutAtCaret, BlockLayoutKind } from '../content-bridge';
import { engineOf } from '../request-rect';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/** A node of the engine's document. */
type ProseNode = Editor['state']['doc'];

/** A block a host's layout panel lays out: where it starts, its node, and the kind of controls it takes. */
interface LaidOutBlock {
  pos: number;
  node: ProseNode;
  kind: BlockLayoutKind;
}

/** The kind of controls a block of the node `type` takes, as the web's toolbar of that block draws them. */
const LAYOUT_KINDS: Readonly<Record<string, BlockLayoutKind>> = {
  table: 'table',
  columns: 'columns',
  section: 'section',
  codeBlock: 'code',
};

/** The kind `node` is laid out as: its type's, or an image's for a media block that takes an alignment; none else. */
function kindOf(node: ProseNode): BlockLayoutKind | undefined {
  const kind = LAYOUT_KINDS[node.type.name];
  if (kind !== undefined) return kind;
  return node.isAtom && node.isBlock && node.type.spec.attrs?.['align'] !== undefined ? 'image' : undefined;
}

/**
 * The innermost block `editor`'s selection is in, or picks whole, that a host's layout panel lays out; null where
 * there is none, or in an editor that takes no edit. It is read from the document and the selection as they are, so
 * it follows the block through any change and is gone with it.
 */
export function laidOutBlockOf(editor: IEditor): LaidOutBlock | null {
  if (!editor.isEditable()) return null;
  const selection = engineOf(editor)?.state.selection;
  if (selection === undefined) return null;
  // A block picked whole: a NodeSelection carries its node, as the facade's `isNode` reads it.
  const picked = 'node' in selection ? (selection.node as ProseNode) : undefined;
  if (picked !== undefined) {
    const kind = kindOf(picked);
    if (kind !== undefined) return { pos: selection.from, node: picked, kind };
  }
  const { $from } = selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth);
    const kind = kindOf(node);
    if (kind !== undefined) return { pos: $from.before(depth), node, kind };
  }
  return null;
}

/** Whether the host's layout panel is open, as `setLayoutPanel` takes it. */
const isLayoutPanelArgs = (args: unknown): args is { open: boolean } =>
  typeof args === 'object' &&
  args !== null &&
  !Array.isArray(args) &&
  Object.keys(args).length === 1 &&
  typeof (args as { open?: unknown }).open === 'boolean';

/**
 * Says whether the host's layout panel is open, so a snapshot reads which layout choices the block can take only
 * meanwhile. Answers false, changing nothing, for arguments other than `{ open: boolean }`.
 */
export function setLayoutPanel(context: SnapshotContext, args: unknown): boolean {
  if (!isLayoutPanelArgs(args)) return false;
  context.layoutPanel = args.open;
  return true;
}

/** `value` where it is one of `tokens`; absent otherwise, as for a key the block sets no value for. */
function tokenOf<Token extends string>(tokens: readonly Token[], value: unknown): Token | undefined {
  return (tokens as readonly unknown[]).includes(value) ? (value as Token) : undefined;
}

/** Keeps the keys of `fields` that hold a value, so a key the block does not set is absent, not undefined. */
function definedOf<Fields extends object>(fields: Fields): Fields {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as Fields;
}

/** The heaviest one lane weighs against its siblings, as `setColumnsLayout` takes a weight. */
const LANE_WEIGHT_MAX = 12;

/** A columns block's weights: one whole weight of 1 to 12 per lane, or every lane 1 where it stores none that fits. */
function weightsOf(ratio: unknown, lanes: number): number[] {
  const valid =
    Array.isArray(ratio) &&
    ratio.length === lanes &&
    ratio.every((weight) => Number.isInteger(weight) && weight >= 1 && weight <= LANE_WEIGHT_MAX);
  return valid ? (ratio as number[]) : Array.from({ length: lanes }, () => 1);
}

/** A table's column shares, or null for a table that lets its cells size its columns. */
function columnWidthsOf(widths: unknown): number[] | null {
  return Array.isArray(widths) && widths.every((width) => typeof width === 'number') ? (widths as number[]) : null;
}

/**
 * The layout of the block the selection is in that a host's layout panel lays out, read from the block's own
 * attributes, with its kind and its rect in the page: null where the selection is in none.
 */
export const layoutOf: SnapshotProducer<BlockLayoutAtCaret | null> = ({ editor }) => {
  const block = laidOutBlockOf(editor);
  const drawn = block === null ? null : engineOf(editor)?.view.nodeDOM(block.pos);
  if (block === null || !(drawn instanceof HTMLElement)) return null;
  const { pos, node, kind } = block;
  const { attrs } = node;
  const type = node.type.name;
  const width =
    attrs.width === 'full' || (typeof attrs.width === 'number' && attrs.width > 0) ? attrs.width : undefined;
  const { x, y, width: across, height } = drawn.getBoundingClientRect();
  return definedOf<BlockLayoutAtCaret>({
    pos,
    type,
    kind,
    rect: { x, y, width: across, height },
    align: tokenOf(ALIGNS, attrs.align),
    width,
    spaceBefore: tokenOf(SPACES, attrs.spaceBefore),
    spaceAfter: tokenOf(SPACES, attrs.spaceAfter),
    columns:
      type === 'columns'
        ? definedOf({ ratio: weightsOf(attrs.ratio, node.childCount), valign: tokenOf(VALIGNS, attrs.valign) })
        : undefined,
    table: type === 'table' ? { columnWidths: columnWidthsOf(attrs.columnWidths) } : undefined,
    section:
      type === 'section'
        ? definedOf({
            background: tokenOf(SECTION_BACKGROUNDS, attrs.background),
            padding: tokenOf(SPACES, attrs.padding),
            width: tokenOf(SECTION_WIDTHS, attrs.width),
          })
        : undefined,
  });
};
