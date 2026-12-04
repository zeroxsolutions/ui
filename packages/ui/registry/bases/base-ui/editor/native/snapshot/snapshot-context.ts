import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChromeSource } from '../chrome-source';

/** What a snapshot's producers and the bridge's commands read, as the content bridge holds it. */
export interface SnapshotContext {
  editor: IEditor;
  source: ChromeSource;
  /** What the author typed after the `/` of the open slash menu; null with no menu open. */
  slashQuery: string | null;
  /** What the host's presets panel last searched by; empty for no search. */
  presetQuery: string;
}

/** Reads one field of a snapshot at the caret. */
export type SnapshotProducer<Field> = (context: SnapshotContext) => Field;
