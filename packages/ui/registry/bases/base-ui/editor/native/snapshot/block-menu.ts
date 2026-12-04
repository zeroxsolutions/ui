import type { BlockMenuItem, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { MenuItemSnapshot } from '../content-bridge';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/** The editors whose content asked a host for the block menu, until the host dismisses it. */
const BLOCK_MENU_REQUESTS = new WeakSet<IEditor>();

/** The callbacks waiting on whether each editor asks for the block menu, by the editor. */
const BLOCK_MENU_LISTENERS = new WeakMap<IEditor, Set<() => void>>();

const notify = (editor: IEditor) => BLOCK_MENU_LISTENERS.get(editor)?.forEach((listener) => listener());

/** Calls `listener` each time `editor` starts or stops asking a host for the block menu; the returned function stops it. */
export function onBlockMenuRequestChange(editor: IEditor, listener: () => void): () => void {
  let listeners = BLOCK_MENU_LISTENERS.get(editor);
  if (listeners === undefined) {
    listeners = new Set();
    BLOCK_MENU_LISTENERS.set(editor, listeners);
  }
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Records that `editor`'s content asked a host for the block menu, which its snapshots then carry. */
export function openBlockMenuRequest(editor: IEditor): void {
  BLOCK_MENU_REQUESTS.add(editor);
  notify(editor);
}

/** Whether `editor`'s content asks a host for the block menu, until the host closes it. */
export function asksForBlockMenu(editor: IEditor): boolean {
  return BLOCK_MENU_REQUESTS.has(editor);
}

/** Stops `editor` asking for the block menu, as the host closed it; false where it asks for none. */
export function dismissBlockMenuRequest(editor: IEditor): boolean {
  if (!BLOCK_MENU_REQUESTS.delete(editor)) return false;
  notify(editor);
  return true;
}

/**
 * The items the web's `DocumentEditorBlockMenu` draws for the block the grip picked: those it shows, a group's items
 * expanded as the menu opens it. None while the content asks for no block menu, so a snapshot then reads no item.
 */
function offeredItems({ editor, source }: SnapshotContext): BlockMenuItem[] {
  if (!BLOCK_MENU_REQUESTS.has(editor)) return [];
  return source
    .blockMenu()
    .flatMap((item) => (item.items ? item.items(editor) : [item]))
    .filter((item) => item.visible?.(editor) ?? true);
}

/** Whether `item` can run on the picked block: it names no reason it cannot, and its command can run there. */
function canRun(editor: IEditor, item: BlockMenuItem, reason: string | null): boolean {
  return reason === null && editor.can(item.command, item.args);
}

/**
 * The items the block menu offers for the block the grip picked, as the web's menu draws them: in its order, each
 * with its group, whether it is the block's current choice, and whether it can run, and why not where it names a
 * reason.
 */
export const blockMenuOf: SnapshotProducer<readonly MenuItemSnapshot[]> = (context) =>
  offeredItems(context).map((item): MenuItemSnapshot => {
    const { editor } = context;
    const reason = item.disabledReason?.(editor) ?? null;
    return {
      id: item.id,
      label: item.title,
      keywords: [],
      ...(item.group === undefined ? {} : { group: item.group }),
      ...(item.separatorBefore ? { separatorBefore: true } : {}),
      ...(item.destructive ? { destructive: true } : {}),
      ...(item.checkbox ? { checkbox: true } : {}),
      ...(reason === null ? {} : { disabledReason: reason }),
      ...(item.active === undefined ? {} : { active: item.active(editor) }),
      can: canRun(editor, item, reason),
    };
  });

/** Whether `args` is an object holding a string `id` and nothing else; the host's JSON is not trusted. */
function isItemArgs(args: unknown): args is { id: string } {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return false;
  const keys = Object.keys(args);
  return keys.length === 1 && keys[0] === 'id' && typeof (args as { id: unknown }).id === 'string';
}

/**
 * Runs the block menu's item `id` on the block the grip picked, with the item's own arguments, as the web's menu
 * runs it when it is pressed. Answers false, changing nothing, for arguments other than `{ id: string }`, an id the
 * menu offers no item by, an item that cannot run, or while the content asks for no block menu.
 */
export function runBlockMenuItem(context: SnapshotContext, args: unknown): boolean {
  if (!isItemArgs(args)) return false;
  const { editor } = context;
  const item = offeredItems(context).find(({ id }) => id === args.id);
  if (item === undefined || !canRun(editor, item, item.disabledReason?.(editor) ?? null)) return false;
  return editor.run(item.command, item.args);
}
