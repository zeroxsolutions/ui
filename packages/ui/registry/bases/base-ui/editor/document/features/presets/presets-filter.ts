import type { BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';

/**
 * Whether `preset`'s label or one of its keywords holds `query`, in any case, as a presets panel's search finds it.
 * Every preset matches a query of spaces or none.
 */
export function presetMatches(preset: Pick<BlockPreset, 'label' | 'keywords'>, query: string): boolean {
  const wanted = query.trim().toLocaleLowerCase();
  return [preset.label, ...preset.keywords].some((word) => word.toLocaleLowerCase().includes(wanted));
}
