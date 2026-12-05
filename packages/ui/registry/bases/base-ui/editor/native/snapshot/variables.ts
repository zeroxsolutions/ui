import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import { matchesVariable } from '../../profiles/variables/variable-match';
import { deleteVariableQuery, variableQueryOf } from '../use-variable-requests';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/**
 * The declared variables the open variable menu lists: while the content asks for the menu, those whose label or
 * name holds the query typed after the variable's opening, as the web's `{{` menu filters them; while the host's own
 * menu is open with none typed, all of them. None while no variable menu is open.
 */
export const variablesOf: SnapshotProducer<readonly VariableDeclaration[]> = ({ editor, source, variablePanel }) => {
  const query = variableQueryOf(editor);
  if (query !== null) return source.variables().filter((declaration) => matchesVariable(declaration, query));
  return variablePanel ? source.variables() : [];
};

/** Whether `args` is an object holding `key` alone, of the type `typeof` names; the host's JSON is not trusted. */
function holdsOnly(args: unknown, key: string, type: 'boolean' | 'string'): args is Record<string, unknown> {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return false;
  const keys = Object.keys(args);
  return keys.length === 1 && keys[0] === key && typeof (args as Record<string, unknown>)[key] === type;
}

/**
 * Opens the host's variable menu with no variable's opening typed, as from its toolbar, or closes it. Answers false,
 * changing nothing, for arguments other than `{ open: boolean }`.
 */
export function setVariablePanel(context: SnapshotContext, args: unknown): boolean {
  if (!holdsOnly(args, 'open', 'boolean')) return false;
  context.variablePanel = args.open === true;
  return true;
}

/**
 * Inserts the declared variable `name` at the caret, as a pick from the web's `{{` menu does: the opening and the
 * query typed after it are deleted first, where the content asked for the menu. Answers false, changing nothing,
 * for arguments other than `{ name: string }` and for a name the profile does not declare.
 */
export function insertVariable({ editor, source }: SnapshotContext, args: unknown): boolean {
  if (!holdsOnly(args, 'name', 'string')) return false;
  const { name } = args;
  if (!source.variables().some((declaration) => declaration.name === name)) return false;
  if (!editor.can('insertVariable', { name })) return false;
  deleteVariableQuery(editor);
  return editor.run('insertVariable', { name });
}
