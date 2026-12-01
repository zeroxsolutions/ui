# Native editors (project 4)

Decided 2026-11-28 with the owner, after the web round of extensions (profiles, block library, presets,
uploads, layout and text) was provisionally approved. Native follows for everything the web editors do; the
owner then reviews web and native side by side and approves before editor-core 0.2.0 is published, ui is
deployed and travel is updated.

## Why

The editors exist on the web only. Travel's staff edit templates and its end users compose messages, and both
work on phones and tablets as much as on a desktop. The owner wants the same editors in the React Native
registry, used by both: admins (templates, on a tablet or a phone) and end users (composing, mostly on a
phone).

## Goals

1. Native registry items for the Document Editor and its read-only Viewer, the email editor with its preview,
   and the SMS editor, in both registries the native build publishes (`nativewind-*`, `uniwind-*`) and in the
   eight styles.
2. Everything the web editors do, they do: every block of the block library, the slash menu, the block menu,
   presets, uploads, layout (align, width, full width, columns, table widths, section) and text styling
   (align, colour, background, lead and small), variables, validation messages, read-only and locked
   structure. A document, an email and an SMS written on one platform open and save unchanged on the other.
3. Phone first, tablet well: the formatting toolbar rides above the keyboard by default, and a host may place
   it in a screen header instead; menus and pickers open as bottom sheets sized for a thumb, except the slash and
   variable menus, which open as a non-modal panel above the keyboard; a tablet in landscape shows what the web
   shows beside the editor (the presets panel, the email preview) beside it.
4. Native pickers: an upload takes a photo from the camera or the library, or a file from the device's files,
   and hands it to the host's upload callback.
5. Docs: each editor's page on the native docs site, with demos in native-preview's web export, and native
   appearance covered by the visual suite. The docs' QR is hidden: the stores' Expo Go opens SDK 58 only, so it
   would open nothing (owner, 2026-12-01). The owner reviews native through the web exports.

## Non-goals

- A native text engine. Text is edited by the web editor's engine inside a WebView.
- New editor features beyond what the web has. A feature the web lacks goes to the web first.
- Offline storage or sync: the host owns where a document lives, as on the web.

## Anti-goals

- A document that saves differently on native than on the web, or a block, mark or layout value the web
  cannot open.
- Chrome that looks like a web page inside an app: toolbars, menus, sheets and pickers are `native-ui`
  components in the active style, never the web registry's popovers drawn in the WebView.
- A popover, toolbar or caret hidden behind the keyboard.
- A host that has to know about the WebView: it passes the same value, `onChange` and `messages` props it
  passes on the web, the standard features by name, and an `upload` callback of the same shape that takes a
  native file. Its own features and blocks live in one file the item writes once and the host owns.

## Approaches

1. **Editing surface in a WebView, chrome native (owner picked).** Only the editable content (Tiptap and
   ProseMirror, from the web registry) runs in a WebView. Everything around it is native: the keyboard
   toolbar, the slash and block menus, colour and layout pickers, link and upload sheets, presets panel and
   email preview. The two sides talk over a typed bridge that carries editor-core's commands one way and the
   editor's state (selection, active marks and block, what each command `can` do, the document) the other.
   More work than (2), but the app feels native and the chrome follows the native style.
2. Whole web editor in a WebView, chrome included. Fastest and identical to the web, but it reads as an
   embedded page: the toolbar does not follow the keyboard, popovers fall under it, uploads go through the
   browser's file input. The web editor was already tight at 375px.
3. A native rich-text library. Rewrites editing, cannot keep documents identical to the web, and contradicts
   the owner's 2026-11-20 call for a WebView engine.

## Design

- **Engine.** The editing surface is an Expo DOM component (`'use dom'`, `@expo/dom-webview`, Expo SDK 56, React
  Native 0.85.3, React 19.2.3; the items pin SDK 56's versions and the apps follow `@nx/expo`):
  the web registry's editor runs as React inside the WebView, and props and function props cross the bridge
  without a hand-written message protocol. On the native-preview web export the same component renders
  directly in the page.
- **Bridge.** The native side holds no copy of the document. It sends commands by name with their arguments
  (`run(name, args)` as editor-core defines them) and receives, on every transaction, a state snapshot:
  document JSON for `onChange`, selection, active marks and node, the layout of the block at the caret, and
  `can` for the commands the chrome shows. Snapshots are batched to one per frame. Undo and redo are
  commands like the rest.
- **Content look.** Inside the WebView, the content is drawn by the same web CSS and `cn-*` slots as the web
  editor in the active style and theme, so a table or a callout looks the same on both. The host's style and
  theme cross the bridge and switch without a reload.
- **Chrome.** Built only from `native-ui` parts and their slots, in the eight styles, as the web's families 1:1:
  the same roots and parts (`DocumentEditor`, `DocumentEditorContent`, `DocumentEditorToolbar`,
  `DocumentEditorSlashMenu`, `DocumentEditorBlockMenu`, `EmailEditor`, `EmailEditorToolbar`, `EmailEditorTabs`,
  `EmailEditorContent`, `EmailEditorPreview`, `EmailEditorFooter`, `SmsEditor` with its `SmsEditorMeter`,
  `EmailPreview`, `EditorPresetsPanel`, `VariableMenu`, over the shared `EditorToolbar` and `EditorMenu`). A
  root given no children draws the default arrangement; a host composes the parts as it does on the web.
  - toolbar: marks, text align, colour, link, block type, undo/redo, and a key that opens the slash menu; by
    default it sits in an `EditorKeyboardDock` above the keyboard and at the bottom edge when the keyboard is
    down, and a host may place it in a screen header;
  - block menu, presets, colour, layout (align, width, full width, columns, table, section) and link: bottom
    sheets on a phone, popovers anchored to the block on a tablet;
  - slash and variable menus: a non-modal panel above the keyboard on a phone and at the anchor on a tablet, so
    the caret stays in the content while the author types the query (owner, 2026-12-01);
  - the block toolbar the web shows over a selected image, column set, table or section opens the same
    controls in a sheet on a phone.
- **Touch in the content.** Width handles, column dividers and table borders stay in the content and take
  touch through pointer events, with targets of at least 44pt. A block moves by Move up / Move down in the block
  menu, and by long-press on its grip, which is new touch code in the web editor and its own task after the email
  editor, in this release (owner, 2026-12-01). A preset is inserted by tap at the caret's top-level position, as
  a panel click is on the web.
- **Uploads.** The native `upload` callback has the web's shape with a native file:
  `(file: { uri; name; mimeType; size }, { signal, onProgress }) => Promise<{ url }>`. The pickers are
  `expo-image-picker` (camera and library) and a document picker for files. The in-flight state, the local
  preview, cancel, retry and the URL checks behave as on the web.
- **Email and SMS.** The email editor is the Document Editor with the email profile, as on the web; its
  preview renders the email HTML from editor-core's renderer in its own WebView, side by side on a tablet
  and behind a tab on a phone. The SMS editor keeps its counter and segment readout in native chrome.
- **Accessibility.** Chrome uses native roles and labels; the content keeps the web editor's ARIA, which the
  platform screen readers read inside the WebView. Words come from `messages` with English defaults, the
  same keys as the web.
- **Tests.** Bridge and chrome logic in unit and component specs (jest-expo), editing behaviour through the
  native-preview web export in e2e, appearance in the visual suite over that export, all following the
  repository's testing rules. The native visual suite captures about 300 pictures: the full matrix (both engines,
  8 styles, light and dark, two widths) for four screens, the three editors at rest and one with a panel open, and
  Vega and Lyra in light and dark, NativeWind at 375, for the other screens.

## Not verified by the suites

The web exports draw the DOM file in the page: no WebView, bridge, native keyboard or Expo Go runs in any suite.
Each item below needs a development build or an SDK 56 Expo Go on a device. Whether the editors are published
before anyone has seen them is the owner's call at the review.

1. The content renders on `@expo/dom-webview` in a release build, iOS and Android, both engines; first paint time
   with the whole CSS and fonts.
2. The ready handshake: a value, style or theme changed while loading arrives; the document survives the system
   killing the WebView.
3. Typing at speed with the host echoing `value`: no lost key, the caret still; a long document's snapshot cost per
   frame across the bridge. IME (Vietnamese Telex), autocorrect, dictation, predictive text.
4. The toolbar rides above the keyboard, the iOS accessory bar hidden, the caret behind neither; Android
   edge-to-edge, a late keyboard height, a tablet with a hardware keyboard, split view, rotation with a sheet open.
5. Opening a panel: whether the keyboard and the WebView's selection survive, and commands land at the old
   selection. Slash filtering while typing.
6. Touch: width handles, column dividers, table borders at 44pt; long-press move; scroll against drag; text
   selection handles against the toolbar; nested scrolling.
7. Camera, library and file pickers, permission prompts and refusal; a `file:` preview in the content; progress,
   cancel, retry; the app sent to the background mid-upload; a pasted image and its base64 cost; memory on a large
   photo.
8. Link taps open the system browser and never navigate the WebView; `mailto:`, `tel:`.
9. VoiceOver and TalkBack: the content inside the WebView, focus between it and the native toolbar, names, the
   meter's announcements, sheet focus and return.
10. The email renderer on Hermes; the preview frame's height, dark mode, scrolling in a WebView inside a
    ScrollView; `matchContents` of the Viewer.
11. Safe areas, notch, the Android back button with a panel open, dark mode switched by the system.
12. SDK 56 itself: React 19.2.3 with Paper's version check, Reanimated 4.3.1 motion of every item, hardware keys on
    Android, an EAS update loading a DOM bundle.

## Calls made by the writer (2026-11-28, after the builder check)

Open to the owner's review.

1. **How the web editor reaches a host.** The native build copies the web editor's sources, with their `cn-*`
   slots, into the native items under `components/editor/web/`, with their imports pointed at that folder, and the
   items declare those sources' npm packages. One install, no new published package. Listing the web items as
   dependencies instead would write web `button`, `utils` and icon files over the native ones, and their
   `@zui/...` names would resolve to the native registry.
   Revised 2026-11-28 during planning: the first version listed the web items as URL dependencies. Revised
   2026-12-01 (owner): the copy keeps its slots instead of being resolved per style, because the resolved copy
   drops every rule a slot carries under a state or `:has()`.
2. **The content's CSS.** The native build compiles the web editor's stylesheet and the eight style sheets over
   the slotted sources, once per style and theme, with the web registry's Tailwind 4, and ships it in the item as
   plain CSS that the DOM component loads. The host's
   own Tailwind (3 under NativeWind, 4 under Uniwind) never builds it, so both engines ship the same content
   look.
3. **The WebView.** Expo DOM components on their default WebView, which in SDK 56 is `@expo/dom-webview`, a
   dependency of `expo` itself, so a development build or an Expo Go of SDK 56 has it.
   Revised 2026-11-28 during planning: the first version named `react-native-webview` as the default.
4. **Uploads.** The in-flight store lives on the native side, beside the pickers, and owns the `AbortSignal`
   and progress. The content shows the local preview and status it is sent. An image pasted or dropped inside
   the content is passed to the native side as a file in the app's cache and uploads through the same store,
   so paste and drop work as on the web.
5. **Controlled value.** The snapshot carries `can` for every command the chrome shows, because a call across
   the bridge is asynchronous. `onChange` fires from the snapshot at most once per frame. A `value` the content
   sent and the host has not yet acknowledged is an echo and is not applied: the native side keeps the values it
   handed to `onChange` with their revisions (email by object identity, SMS by string equality), a value matching
   revision n is an echo and forgets every revision below n, and a value matching none replaces the document. So
   the round trip never resets the caret, and an older document the host restores is applied. Expo DOM
   components start from frozen props, so the content says when it is ready, and again after the system reloads
   it, and the native side answers by sending every prop again.
6. **What crosses the bridge.** DOM component props are JSON, and only top-level function props are called
   across it. So `features` crosses as the standard features' names, a host's own features, email blocks and
   presets sit in the owned file of the anti-goals, and a message that is a function (`uploading(fileName)`) is evaluated on the
   native side and crosses as a string.
7. **Move up / Move down** do not exist on the web; they land there first, in editor-core and the web block
   menu, before native uses them.
8. **Both engines.** `nativewind-*` and `uniwind-*`, and both preview apps (`native-preview`,
   `native-preview-uniwind`), carry every editor item and demo.

## Left to the builder

- The bridge's module layout and how snapshots are diffed.
- The keyboard-tracking library, if Expo's own APIs do not keep the toolbar above the keyboard on both
  platforms.
- The document picker package.
- The breakpoint between the phone and tablet layouts (follow the web's 40rem where it applies).
- How native-preview's demos reuse the web demos' content.
