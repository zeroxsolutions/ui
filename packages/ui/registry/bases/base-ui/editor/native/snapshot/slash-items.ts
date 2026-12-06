import { filterSlashItems, groupByHeading } from '@zeroxsolutions/editor-core/document/ui/index';
import type { MenuItemSnapshot } from '../content-bridge';
import { slashQueryOf } from '../use-slash-requests';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/**
 * The items the open slash menu offers at the caret, as `SlashMenu` lists them: those whose title or keywords hold
 * its query and whose command can run at the caret, in the order of their headings. None while no slash menu is
 * open, so a snapshot then reads no item's `can`.
 */
export const slashItemsOf: SnapshotProducer<readonly MenuItemSnapshot[]> = ({ editor, source, slashQuery }) => {
  if (slashQuery === null) return [];
  const offered = filterSlashItems([...source.slash()], slashQuery).filter((item) =>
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

/** Whether `args` is an object holding `key` alone, whose value `holds` accepts; the host's JSON is not trusted. */
function holdsOnly<Value>(
  args: unknown,
  key: string,
  holds: (value: unknown) => value is Value,
): args is {
  [field: string]: Value;
} {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return false;
  const keys = Object.keys(args);
  return keys.length === 1 && keys[0] === key && holds((args as Record<string, unknown>)[key]);
}

const isString = (value: unknown): value is string => typeof value === 'string';
const isQuery = (value: unknown): value is string | null => value === null || typeof value === 'string';

/**
 * Opens the slash menu the host draws with no `/` typed, as from its toolbar, searching by `query`, or closes it with
 * null. Answers false, changing nothing, for arguments other than `{ query: string | null }`.
 */
export function setSlashQuery(context: SnapshotContext, args: unknown): boolean {
  if (!holdsOnly(args, 'query', isQuery)) return false;
  context.hostSlashQuery = args.query;
  return true;
}

/**
 * Inserts the slash menu's item `id`, as `SlashMenu` does when it is picked: the `/query` of the menu the content
 * asked for is deleted, then the item's command runs. A `/query` the author dismissed stays. Answers false, changing
 * nothing, for arguments other than `{ id: string }`, an id the editor offers no item by, or an item whose command
 * cannot run at the caret.
 */
export function insertSlashItem({ editor, source }: SnapshotContext, args: unknown): boolean {
  if (!holdsOnly(args, 'id', isString)) return false;
  const item = source.slash().find(({ id }) => id === args.id);
  if (item === undefined || !editor.can(item.command, item.args)) return false;
  const query = slashQueryOf(editor) === null ? null : editor.triggerQuery('/');
  if (query) editor.run('deleteRange', { from: query.from, to: query.to });
  return editor.run(item.command, item.args);
}
