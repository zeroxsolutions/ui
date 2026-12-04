import { filterSlashItems, groupByHeading } from '@zeroxsolutions/editor-core/document/ui/index';
import type { MenuItemSnapshot } from '../content-bridge';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/**
 * The items the slash menu offers at the caret, as `SlashMenu` lists them: those whose title or keywords hold the
 * typed query and whose command can run at the caret, in the order of their headings. With no query, as for a menu
 * the host opens from its toolbar, every item that can run.
 */
export const slashItemsOf: SnapshotProducer<readonly MenuItemSnapshot[]> = ({ editor, source, slashQuery }) => {
  const offered = filterSlashItems([...source.slash()], slashQuery ?? '').filter((item) =>
    editor.can(item.command, item.args),
  );
  return groupByHeading(offered).flatMap(([heading, items]) =>
    items.map(({ id, title, description, keywords }): MenuItemSnapshot => ({
      id,
      label: title,
      group: heading,
      keywords: keywords ?? [],
      ...(description === undefined ? {} : { description }),
      can: true,
    })),
  );
};

/** Whether `args` is what `insertSlashItem` takes, which the host sends as JSON the content cannot trust. */
function isSlashItemArgs(args: unknown): args is { id: string } {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return false;
  const keys = Object.keys(args);
  return keys.length === 1 && keys[0] === 'id' && typeof (args as { id: unknown }).id === 'string';
}

/**
 * Inserts the slash menu's item `id` in place of the typed `/query`, as `SlashMenu` does when it is picked: the
 * query is deleted, then the item's command runs. Answers false, changing nothing, for arguments other than
 * `{ id: string }`, an id the editor offers no item by, or an item whose command cannot run at the caret.
 */
export function insertSlashItem({ editor, source }: SnapshotContext, args: unknown): boolean {
  if (!isSlashItemArgs(args)) return false;
  const item = source.slash().find(({ id }) => id === args.id);
  if (item === undefined || !editor.can(item.command, item.args)) return false;
  const query = editor.triggerQuery('/');
  if (query) editor.run('deleteRange', { from: query.from, to: query.to });
  return editor.run(item.command, item.args);
}
