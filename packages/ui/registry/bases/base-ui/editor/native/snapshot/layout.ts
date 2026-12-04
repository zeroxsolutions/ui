import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  ALIGNS,
  SECTION_BACKGROUNDS,
  SECTION_WIDTHS,
  SPACES,
  VALIGNS,
} from '@zeroxsolutions/editor-core/template/layout/index';
import type { BlockLayoutAtCaret } from '../content-bridge';
import type { ChromeRequest } from '../protocol';
import { engineOf } from '../request-rect';
import type { SnapshotProducer } from './snapshot-context';

/** The block a host's layout panel shows: where it starts, and the kind the content named it by. */
export interface LayoutRequest {
  pos: number;
  kind: Extract<ChromeRequest, { type: 'block-toolbar' }>['kind'];
}

/** The block each editor's content asked a host to show the toolbar of, until the host dismisses it. */
const LAYOUT_REQUESTS = new WeakMap<IEditor, LayoutRequest>();

/** The callbacks waiting on which block each editor asks a host to lay out, by the editor. */
const LAYOUT_LISTENERS = new WeakMap<IEditor, Set<() => void>>();

const notify = (editor: IEditor) => LAYOUT_LISTENERS.get(editor)?.forEach((listener) => listener());

/** Calls `listener` each time `editor` starts or stops asking a host to lay out a block; the returned function stops it. */
export function onLayoutRequestChange(editor: IEditor, listener: () => void): () => void {
  let listeners = LAYOUT_LISTENERS.get(editor);
  if (listeners === undefined) {
    listeners = new Set();
    LAYOUT_LISTENERS.set(editor, listeners);
  }
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Records that `editor`'s content asked a host for the toolbar of the block at `request.pos`, in place of any other. */
export function openLayoutRequest(editor: IEditor, request: LayoutRequest): void {
  LAYOUT_REQUESTS.set(editor, request);
  notify(editor);
}

/** Stops `editor` asking for a block's toolbar, as the host closed it; false where it asks for none. */
export function dismissLayoutRequest(editor: IEditor): boolean {
  if (!LAYOUT_REQUESTS.delete(editor)) return false;
  notify(editor);
  return true;
}

/** The block whose toolbar `editor`'s content asks a host for; null while it asks for none. */
export function layoutRequestOf(editor: IEditor): LayoutRequest | null {
  return LAYOUT_REQUESTS.get(editor) ?? null;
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
 * The layout of the block whose toolbar the content asks a host for, read from the block's own attributes: null
 * while it asks for none, so a snapshot reads no block meanwhile, and where no block starts at the position asked.
 */
export const layoutOf: SnapshotProducer<BlockLayoutAtCaret | null> = ({ editor }) => {
  const request = LAYOUT_REQUESTS.get(editor);
  if (request === undefined) return null;
  const node = engineOf(editor)?.state.doc.nodeAt(request.pos);
  if (!node) return null;
  const { attrs } = node;
  const type = node.type.name;
  const width =
    attrs.width === 'full' || (typeof attrs.width === 'number' && attrs.width > 0) ? attrs.width : undefined;
  return definedOf<BlockLayoutAtCaret>({
    pos: request.pos,
    type,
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
