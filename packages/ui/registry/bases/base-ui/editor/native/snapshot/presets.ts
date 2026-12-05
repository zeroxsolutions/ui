import { presetMatches } from '../../document/features/presets/presets-filter';
import type { PresetSnapshot } from '../content-bridge';
import type { SnapshotContext, SnapshotProducer } from './snapshot-context';

/** A preset as the slash menu offers it, the one place the editor names every preset its features hold. */
interface OfferedPreset {
  id: string;
  label: string;
  description: string;
  keywords: readonly string[];
}

/**
 * The presets the editor's features hold, read off their slash items, which `presetsFeature` writes as an
 * `insertPreset` item for each preset, carrying its id.
 */
function offeredPresets({ source }: SnapshotContext): OfferedPreset[] {
  return source.slash().flatMap(({ command, args, title, description, keywords }) => {
    const id: unknown = command === 'insertPreset' ? (args as { id?: unknown } | undefined)?.id : undefined;
    return typeof id === 'string'
      ? [{ id, label: title, description: description ?? '', keywords: keywords ?? [] }]
      : [];
  });
}

/** How many presets the editor's features hold; the toolbar's presets key is drawn for one or more. */
export function presetCountOf(context: SnapshotContext): number {
  return offeredPresets(context).length;
}

/**
 * The presets the open presets panel lists, as the web's `EditorPresetsPanel` lists them: those the editor can hold
 * somewhere, read as those it can insert at the start of the document, whose label or keywords hold the query. Each
 * `can` is whether a tap inserts it at the top level. None while the panel is closed, so a snapshot then reads no
 * preset's `can`.
 */
export const presetsOf: SnapshotProducer<readonly PresetSnapshot[]> = (context) => {
  const { editor, presetQuery } = context;
  if (presetQuery === null) return [];
  return offeredPresets(context)
    .filter((preset) => presetMatches(preset, presetQuery) && editor.can('insertPreset', { id: preset.id, at: 0 }))
    .map((preset) => ({ ...preset, can: editor.can('insertPreset', { id: preset.id, level: 'top' }) }));
};

/** Whether `args` is an object of exactly `keys`; the host's JSON is not trusted. */
function holdsExactly(args: unknown, keys: readonly string[]): args is Record<string, unknown> {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return false;
  const held = Object.keys(args);
  return held.length === keys.length && keys.every((key) => held.includes(key));
}

/**
 * Opens the host's presets panel, searching by `query`, or closes it with null. Answers false, changing nothing,
 * for arguments other than `{ query: string | null }`.
 */
export function setPresetQuery(context: SnapshotContext, args: unknown): boolean {
  if (!holdsExactly(args, ['query'])) return false;
  const { query } = args;
  if (query !== null && typeof query !== 'string') return false;
  context.presetQuery = query;
  return true;
}

/**
 * Inserts the preset `id` as a tap on the host's presets panel does, at the top level: after the top-level block
 * holding the selection, as a click on the web's panel does. Answers false, changing nothing, for arguments other
 * than `{ id: string, level: 'top' }`, or a preset the editor cannot insert there.
 */
export function insertPreset({ editor }: SnapshotContext, args: unknown): boolean {
  if (!holdsExactly(args, ['id', 'level'])) return false;
  const { id, level } = args;
  if (typeof id !== 'string' || level !== 'top') return false;
  return editor.run('insertPreset', { id, level });
}
