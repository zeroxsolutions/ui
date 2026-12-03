/**
 * What a web editor drawn for a host and the host drawing its chrome send each other: the content asks for a
 * panel with a `ChromeRequest`, and the host answers with a `ChromeCommand`. Every value here crosses a WebView
 * bridge, so each is JSON.
 */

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
  | { type: 'link'; href: string | null; target: string | null; problems: string | null; rect: ContentRect };

/** A command the host runs in the content, by its editor-core name with its arguments. */
export interface ChromeCommand {
  name: string;
  args?: JSONValue;
}

/** A value a WebView bridge carries, as `expo/dom` declares it. */
export type JSONValue = boolean | number | string | null | JSONValue[] | JSONObject;

export interface JSONObject {
  [key: string]: JSONValue | undefined;
}
