/**
 * What a web editor drawn for a host and the host drawing its chrome send each other: the content asks for a
 * panel with a `ChromeRequest`, and the host answers with a `ChromeCommand`. Every value here crosses a WebView
 * bridge, so each is JSON.
 */

import type { SectionLayout } from '@zeroxsolutions/editor-core/template/layout/index';

/**
 * Who draws an editor's toolbars, menus and popovers: the web editor itself (`'web'`), or a host that draws them
 * natively around the content (`'host'`), which the content asks through `onChromeRequest`.
 */
export type EditorChrome = 'web' | 'host';

/** A box in the WebView's coordinates, in CSS pixels from its top left corner, which a host anchors a panel to. */
export interface ContentRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What the content asks the host to open or close. Every request that opens a panel carries the `rect` it anchors to. */
export type ChromeRequest =
  /** The author typed `/` and then `query`; the host shows the slash menu, filtered by `query`, at `rect`. */
  | { type: 'slash'; query: string; rect: ContentRect }
  /** The `/` is gone or the author dismissed the menu with Escape; the host closes the slash menu. */
  | { type: 'slash-closed' }
  /**
   * An email's Link opened on the selection; the host shows the link panel at `rect`, around what the link edits,
   * and answers with `applyLink`. `href` is the link already there, null where the text holds none; `target` is
   * what the link edits, `'text'` or `'button'`; `problems` says why its address cannot change, null where it can.
   */
  | { type: 'link'; href: string | null; target: string | null; problems: string | null; rect: ContentRect }
  /** The author pressed the grip of the block at `pos`; the host shows the block menu at `rect`. */
  | { type: 'block-menu'; pos: number; rect: ContentRect }
  /** The caret is in the block of `kind` at `pos`; the host shows that block's toolbar at `rect`. */
  | { type: 'block-toolbar'; pos: number; kind: 'image' | 'columns' | 'table' | 'section' | 'code'; rect: ContentRect }
  /** The author asked to upload into the `slot` of the block at `pos`, a file of a type `accept` allows. */
  | { type: 'upload'; pos: number; slot: string; accept: string; rect: ContentRect }
  /** The author asked to edit the address held in the `slot` of the block at `pos`, which is `value` now. */
  | { type: 'address'; pos: number; slot: string; value: string; rect: ContentRect }
  /** The author typed a variable's opening and then `query`; the host shows the variable menu, filtered by it, at `rect`. */
  | { type: 'variable'; query: string; rect: ContentRect };

/**
 * The weights a host's layout panel offers a columns block's lanes, as `setColumnsLayout`'s `ratio` takes them: for
 * each lane count, all lanes even, then one lane twice the others. The snapshot reports whether each can run under
 * the key `setColumnsLayout:ratio:<weights joined by commas>`.
 */
export const COLUMN_RATIOS: readonly (readonly number[])[] = [
  [1, 1],
  [2, 1],
  [1, 2],
  [1, 1, 1],
  [2, 1, 1],
  [1, 2, 1],
  [1, 1, 2],
  [1, 1, 1, 1],
];

/**
 * What a section draws as while it sets no value: no background, a medium padding, the content's width. Picking one
 * of these stores no value, on the web's section toolbar and in a host's layout panel alike.
 */
export const SECTION_DEFAULTS = {
  background: 'none',
  padding: 'medium',
  width: 'content',
} as const satisfies Required<SectionLayout>;

/** A command the host runs in the content, by its editor-core name with its arguments. */
export interface ChromeCommand {
  name: string;
  args?: JSONValue;
}

/**
 * The commands the content bridge runs itself rather than the editor, each with the arguments the host sends it.
 * The host runs one as it runs an editor command, by `ChromeCommand.name`.
 */
export type BridgeCommandArgs = {
  /** The host closed the panel `type` named, which the content stops asking for. */
  dismissRequest: { type: ChromeRequest['type'] };
  /**
   * The host opened its slash menu with no `/` typed, as from its toolbar, which searches by `query`; null as it
   * closes it.
   */
  setSlashQuery: { query: string | null };
  /** The host's slash menu inserts the item `id`, in place of the `/query` typed. */
  insertSlashItem: { id: string };
  /** The host's block menu runs its item `id` on the block the grip picked, with the item's own arguments. */
  runBlockMenuItem: { id: string };
  /** The host's presets panel searches the presets by `query`. */
  setPresetQuery: { query: string };
  /** The host's presets panel inserts the preset `id` at `level` of the document. */
  insertPreset: { id: string; level: 'top' };
};

/** A value a WebView bridge carries, as `expo/dom` declares it. */
export type JSONValue = boolean | number | string | null | JSONValue[] | JSONObject;

export interface JSONObject {
  [key: string]: JSONValue | undefined;
}
