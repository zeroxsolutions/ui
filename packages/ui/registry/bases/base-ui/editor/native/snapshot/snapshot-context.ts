import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChromeSource } from '../chrome-source';

/** What a snapshot's producers and the bridge's commands read, as the content bridge holds it. */
export interface SnapshotContext {
  editor: IEditor;
  source: ChromeSource;
  /**
   * What the open slash menu searches by: what the author typed after its `/`, or else what the host's own menu
   * searches by; null with no menu open.
   */
  slashQuery: string | null;
  /** What the host's own slash menu, opened with no `/` typed, searches by; null while it is closed. */
  hostSlashQuery: string | null;
  /**
   * What the host's open presets panel searches by, empty for no search; null while it is closed, when a snapshot
   * reads no preset.
   */
  presetQuery: string | null;
  /** Whether the host's layout panel is open, which the layout choices' `can` keys are read only while. */
  layoutPanel: boolean;
  /**
   * Whether the host's variable menu is open with no variable's opening typed, as from its toolbar, which the
   * declared variables are listed while.
   */
  variablePanel: boolean;
}

/** Reads one field of a snapshot at the caret. */
export type SnapshotProducer<Field> = (context: SnapshotContext) => Field;
