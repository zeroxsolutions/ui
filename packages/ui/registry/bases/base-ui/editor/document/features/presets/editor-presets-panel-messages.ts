/** Every string the presets panel draws. */
export interface EditorPresetsPanelMessages {
  /** The panel's heading, which names its region and its list. */
  title: string;
  /** The search field's label and placeholder. */
  search: string;
  /** What the panel says when the editor can hold none of the presets now, or none matches the search. */
  empty: string;
  /** Why a listed preset's click inserts nothing: it does not fit where a click puts it, though a drop elsewhere does. */
  notAtCaret: string;
}

export const DEFAULT_EDITOR_PRESETS_PANEL_MESSAGES: EditorPresetsPanelMessages = {
  title: 'Presets',
  search: 'Search presets',
  empty: 'No presets fit here',
  notAtCaret: 'Does not fit where a click puts it; drag it to a spot that takes it',
};
