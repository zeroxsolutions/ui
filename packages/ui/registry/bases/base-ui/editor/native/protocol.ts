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
  | { type: 'link'; href: string | null; target: string | null; problems: string | null; rect: ContentRect }
  /** The author pressed the grip of the block at `pos`; the host shows the block menu at `rect`. */
  | { type: 'block-menu'; pos: number; rect: ContentRect }
  /** The author asked to upload into the `slot` of the block at `pos`, a file of a type `accept` allows. */
  | { type: 'upload'; pos: number; slot: string; accept: string; rect: ContentRect }
  /** The author asked to edit the address held in the `slot` of the block at `pos`, which is `value` now. */
  | { type: 'address'; pos: number; slot: string; value: string; rect: ContentRect }
  /** The author typed a variable's opening and then `query`; the host shows the variable menu, filtered by it, at `rect`. */
  | { type: 'variable'; query: string; rect: ContentRect }
  /** The variable's opening is gone or the author dismissed the menu with Escape; the host closes the variable menu. */
  | { type: 'variable-closed' };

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
  /** The host's presets panel opened, or searches the presets by `query`; null as it closes. */
  setPresetQuery: { query: string | null };
  /** The host's presets panel inserts the preset `id` at `level` of the document. */
  insertPreset: { id: string; level: 'top' };
  /**
   * The host's layout panel opened, or closed, on the block the snapshot's `layout` names; the layout choices' `can`
   * keys are read only while it is open.
   */
  setLayoutPanel: { open: boolean };
  /**
   * The host's variable menu opened, or closed, with no variable's opening typed, as from its toolbar; the snapshot
   * lists the declared variables only while it is open or the content asks for the menu.
   */
  setVariablePanel: { open: boolean };
  /**
   * The host's variable menu inserts the declared variable `name`, in place of the variable's opening and the query
   * typed after it.
   */
  insertVariable: { name: string };
  /**
   * The host's upload panel chose `file` for the upload the content last asked for, which the content uploads into
   * that block's slot through the host. `uploading` is the progress's name for it, in the host's words.
   */
  /** The host's address panel holds `value`, which the snapshot's `address` checks as the web's popover does. */
  setAddressDraft: { value: string };
  /** The host's address panel writes `value` into the address field the content last asked it to edit. */
  applyAddress: { value: string };
  /** The host's address panel asks for its upload panel on the same address, as the web popover's Upload tab. */
  uploadAddress: null;
  startUpload: {
    file: { name: string; type: string; size: number; preview: string; uri: string };
    uploading: string;
  };
};

/** A file a native app holds, which its upload is handed: what its picker chose, or a pasted file once it is cached. */
export interface NativeFile {
  /** Where the app reads it, such as a `file:` address. */
  uri: string;
  name: string;
  mimeType: string;
  /** In bytes. */
  size: number;
}

/** A file pasted into the content, which crosses to its native host as its bytes in base64. */
export interface PastedFile {
  name: string;
  mimeType: string;
  /** In bytes. */
  size: number;
  base64: string;
}

/**
 * A host's words for the upload status the content draws, which cross as JSON: each of `UploadMessages`' strings,
 * `uploading` with `{name}` standing for the file's name, and `tooLarge` already naming the host's cap, or null
 * where the host sets none.
 */
export interface HostUploadWords {
  upload: string;
  link: string;
  chooseFile: string;
  dropHint: string;
  takePhoto: string;
  choosePhoto: string;
  uploading: string;
  cancel: string;
  retry: string;
  failed: string;
  tooLarge: string | null;
  notAccepted: string;
  addressRefused: string;
}

/**
 * A host's `ProfileEditorMessages` as they cross to the content as JSON, which `hostProfileWordsOf` builds and the
 * content's `profileMessagesOfHost` reads back.
 */
export interface HostProfileWords {
  /** Each word that is a string, or a record of strings, by its name in `ProfileEditorMessages`. */
  strings: JSONObject;
  /** What each problem says, by its kind: `plain` with no variable, `named` with `{name}` where its name goes. */
  problems: Readonly<Record<string, { plain: string; named: string }>>;
  /** What an image address the email cannot load is told, where the block loads `https:` images only and where not. */
  imageInvalid: { secure: string; open: string };
  /** The upload status's words; absent where the host takes no uploads. */
  uploads?: HostUploadWords;
}

/**
 * What an upload settles as, which the host answers the content with: the address it stored the file at, why not, or
 * why it never will, which offers no retry.
 */
export type UploadSettlement = { url: string } | { error: string } | { refused: string };

/** A value a WebView bridge carries, as `expo/dom` declares it. */
export type JSONValue = boolean | number | string | null | JSONValue[] | JSONObject;

export interface JSONObject {
  [key: string]: JSONValue | undefined;
}
