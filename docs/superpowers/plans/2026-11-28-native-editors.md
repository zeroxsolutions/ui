# Native editors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Document Editor and its Viewer, the email editor with its preview and the SMS editor as React Native
registry items in `nativewind-*` and `uniwind-*`, eight styles each: the web editor's engine edits the content inside
an Expo DOM component, and every piece of chrome around it is native.

**Architecture:** The web editors gain a `chrome: 'host'` mode that draws only the content and hands every menu,
popover and toolbar it would open to the host as a request. A web-side content bridge turns the editor's state
into one snapshot per frame and runs commands by name. A `'use dom'` component in native-ui wraps the two, and
native chrome (keyboard toolbar, sheets, popovers on a tablet) reads the snapshot and sends commands back. The
native build copies the web editor's sources, resolved per style, into the native items, together with the content
CSS that Tailwind 4 compiles for each style.

**Tech Stack:** Expo SDK 58 (`expo@58.0.16`, React Native 0.88.0), Expo DOM components on `@expo/dom-webview`
58.0.2, React 19, Tiptap 3 through `@zeroxsolutions/editor-core`, native-ui parts (`Drawer`, `Popover`,
`ToggleGroup`, `Toggle`, `Tabs`, `Button`), react-native-reanimated 4.8 `useAnimatedKeyboard`, `expo-image-picker`,
`expo-document-picker` ~58.0.4, `expo-file-system` ~58.0.10, Tailwind 4 through `@tailwindcss/postcss`, jest-expo
with `@testing-library/react-native`, vitest browser (Chromium) in `packages/ui`, Playwright over the native-preview
web export.

**Spec:** `docs/superpowers/specs/2026-11-28-native-editors-design.md`

## Where the recon disagrees with the spec

The owner should confirm or overrule each of these before Phase A starts. The tasks below follow the corrections.

1. **Call 3 (the WebView) has the default backwards.** In `expo@58.0.16`, `src/dom/webview-wrapper.tsx` reads
   `dom?.useExpoDOMWebView ?? true`, and `dom.types.ts` documents `useExpoDOMWebView` as `@default true`. So the
   default WebView is `@expo/dom-webview`, not `react-native-webview`. `@expo/dom-webview ~58.0.2` is a runtime
   dependency of `expo` itself, and `@expo/log-box` uses it, so every SDK 58 app has it, Expo Go included.
   `react-native-webview` is only an optional peer. It is installed nowhere in the workspace, and SDK 58 pins it
   at 14.0.1. The plan keeps the default (`@expo/dom-webview`): it sets no `useExpoDOMWebView: false` and adds no
   `react-native-webview`. That still meets what Call 3 is for, QR demos in Expo Go without a development build.
   Task A4 checks this on an iOS and an Android device in Expo Go before anything builds on it. The email preview
   is a second DOM component, not a `react-native-webview`. The Design section's "`@expo/dom-webview`" was right,
   and Call 3 is not.
2. **Call 1 (web items as registry dependencies by URL) breaks a native host.** The closure of `document-editor`,
   `email-editor` and `sms-editor` holds 27 `@shadcn/*` items (`button`, `popover`, `tooltip`, `utils` and more)
   and about 50 `@zui/lucide-*-icon` items. shadcn writes those to `components/ui/button.tsx`, `lib/utils.ts` and
   `components/general/...`, the same paths where the native items live. Answering yes overwrites the native
   files; answering no leaves the web sources importing native ones. The web items also name each other as
   `@zui/<name>`, and in a native host `@zui` is the native registry, so `@zui/document-editor` would resolve to
   the native item itself. Correction: the native build copies the web closure, resolved per style by
   `packages/ui`'s own `styleMapOf` and `styleSource`, into the native items under `components/editor/web/`, with
   imports rewritten to that folder. The items declare the closure's npm packages as dependencies. It is still one
   install and still no new published package (Tasks A3 and F2).
3. **A host cannot pass the web's `features`, or a function inside `messages`, across the bridge.** DOM component
   props are JSON. Only top-level function props are marshalled, as async calls (`expo/src/dom/marshal.tsx`). An
   `EditorFeature` (extensions, node views) and message entries such as `uploading(fileName)` or
   `tooLarge(maxBytes)` are functions, so the anti-goal "the same ... `features` props" cannot hold as written.
   Correction: `features` crosses as the names of the standard kit's features. A host's own features and blocks
   go in `components/editor/content-features.ts`, a file the item writes once and the host then owns, which the
   DOM content imports. Function messages are evaluated on the native side, which holds every argument they take
   (file names, the host's limits), and they cross as strings.
4. **Move up / Move down do not exist on the web.** The web block menu has no move items and editor-core has no
   move command; blocks move by drag only. The spec's non-goal sends a missing feature to the web first, so Task C2
   adds `moveBlock` to editor-core and to the web block menu before native uses it.
5. **No native visual suite exists.** The only `test-visual` target is `packages/ui`'s vitest suite. No native
   project has screenshots, and `native-preview-e2e` covers the NativeWind export only. Task G3 adds the suite,
   and Task G2 adds the Uniwind export to the e2e run (Call 6).

## Global Constraints

- Expo SDK 58: `expo@58.0.16`, `react-native@0.88.0`. DOM components use the default `@expo/dom-webview`, and no
  file sets `useExpoDOMWebView`.
- What a host passes matches the web. The Document Editor takes `content`, `editable`, `onChange(delta)`,
  `features` (by name) and `messages`. `EmailEditor` and `SmsEditor` take the web's props (`profile`, `value`,
  `label`, `messages`, `readOnly`, `presets`, `required`, `structure`, `uploadLimits`, `onChange`, `onBlur`,
  `onValidate`, and for email `renderer`, `previewInput` and `sender`). `upload` is
  `(file: { uri: string; name: string; mimeType: string; size: number }, options: { signal: AbortSignal; onProgress(fraction: number): void }) => Promise<{ url: string }>`.
- A document, an email and an SMS saved on native open on the web with the same `getJSON()`, and the reverse holds
  too. No block, mark or layout value exists on one side only.
- The chrome uses only native-ui parts and their slots, in all eight styles (`vega nova maia lyra mira luma sera
  rhea`). With `chrome: 'host'`, the content draws none of the web's toolbars, popovers or menus.
- No popover, toolbar or caret sits behind the keyboard. Touch targets in the content are at least 44pt.
- Phone layout below a 640px window width, tablet layout at 640px and wider (the web's 40rem). This does not use
  `useIsMobile` (768).
- The content sends at most one snapshot per animation frame, and `onChange` fires at most once per frame. A
  `value` is applied only when it is not an echo of a snapshot the content sent.
- No `blob:` or `data:` address reaches the document, `onChange` or the email render.
- Strings come from `messages`, under the web's keys, with English defaults.
- Every item works in both engines (`nativewind`, `uniwind`) and both preview apps (`native-preview`,
  `native-preview-uniwind`).
- Tests use real input: `userEvent.setup().press/type` in jest-expo, Playwright input in a browser. No spec asserts
  a class name or a measured style, because appearance belongs to Task G3's screenshots. Content behaviour is
  asserted in a real browser (vitest browser in `packages/ui`, Playwright over the export). Every test is run red
  before its code is written. A native module with no JS test instance (`expo-image-picker`,
  `expo-document-picker`, `expo-file-system`) is replaced with `jest.mock` at its module boundary, as
  `avatar-picker.spec.tsx` does.
- Checks go through nx: `CI=true pnpm nx run @zeroxsolutions/native-ui:test -- <path> -t '<name>'`,
  `CI=true pnpm nx run @zeroxsolutions/ui:test -- --run <path>`,
  `CI=true pnpm nx run @zeroxsolutions/editor-core:test -- --run <path>`,
  `CI=true pnpm nx run @zeroxsolutions/native-preview-e2e:e2e -- <spec>`. Push, and let the pre-push hook and CI run
  the full gate.
- Dependencies: `expo-document-picker` and `expo-file-system` join `catalogs.expo` in `pnpm-workspace.yaml`, at
  the versions in `expo/bundledNativeModules.json`. Each web package the preview apps now import (Tiptap,
  CodeMirror, `katex`, `motion` and others) moves to the catalog in the change that adds its second declarer.
- Commits: Conventional Commits, header of 72 characters or fewer, plain ASCII, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Stage by path only. Never stage
  `apps/native-preview-uniwind/uniwind-types.d.ts` or `apps/registry-editor-docs-zone/next-env.d.ts`. Never use a
  bare `git stash`.
- Waits in tests are conditions (`waitFor`, `expect.poll`, a locator), never timers. An assertion that waits on a
  WebView or a DOM component starting cold carries its own deadline (`DRAWN` in `apps/native-preview-e2e`).

## Review Focus

1. **A host echoing `value` through state while the author types fast.** The caret stays put and no keystroke is
   lost, because an echo of an older snapshot is never applied. Test: Task A2 `ignores a value that echoes a
   snapshot it sent, even an older one`. e2e: Task A4 `typing fast in a controlled demo keeps every character`.
2. **An upload cancelled, or its block deleted, while the host's promise is pending.** The native `AbortSignal`
   aborts, a late `{ url }` lands nowhere, and the document is unchanged. Tests: Task D2 `aborts the host's signal
   when the content cancels` and `drops a settle that arrives after cancel`.
3. **Rotating a tablet, or resizing a window, with a sheet open.** The sheet becomes a popover anchored to the same
   block, or the reverse, and its state survives. Test: Task B2 `keeps an open panel's state when the layout
   switches`.
4. **`messages` in another language, including the function entries.** Every chrome string and every in-content
   upload status shows the host's words. Test: Task D2 `shows the host's uploading words for a native file`. e2e:
   Task E1 `a French host sees French in the toolbar, the sheets and an upload`.
5. **A paste of an image larger than the host's `maxBytes`.** It is refused before any byte crosses the bridge,
   with `tooLarge` in the host's words. Test: Task D2 `refuses a pasted file over maxBytes before it crosses`.

---

## Phase A: the bridge, the content and a minimal host

Tasks A1 and A3 run in parallel. A2 follows A1, and A4 follows A2 and A3.

### Task A1: The web editors draw content only for a host

**Files:**

- Create: `packages/ui/registry/bases/base-ui/editor/native/protocol.ts`
- Modify: `packages/ui/registry/bases/base-ui/editor/document/react/editor.tsx`,
  `profiles/email/email-editor.tsx`, `profiles/sms/sms-editor.tsx` (all under
  `packages/ui/registry/bases/base-ui/editor/`)
- Test: `.../editor/native/chrome-host.browser.spec.tsx`

**Interfaces:**

- Produces:
  - `type EditorChrome = 'web' | 'host'`, a prop on `EditorProps`, `EmailEditorProps` and `SmsEditorProps`
    (default `'web'`, so the web is unchanged).
  - `onChromeRequest?(request: ChromeRequest): void` on all three.
  - In `protocol.ts`:
    `type ChromeRequest = { type: 'slash'; query: string } | { type: 'slash-closed' }`. Phases C and D add
    members.
  - `interface ChromeCommand { name: string; args?: JSONValue }`. `JSONValue` is re-declared there to match
    `expo/dom`'s.

- [ ] **Step 1: Write the failing browser specs.** Each spec renders the real editor and types with
      `userEvent`:
  - `draws no toolbar, bubble menu or block menu with chrome host`: `queryByRole('toolbar')`, a menu, and
    `queryByRole('tab', { name: 'Preview' })` are all null for email; `getByRole('textbox', { name: label })` is
    present.
  - `asks the host for the slash menu as the author types`: typing `/he` leads to the request calls
    `[{type:'slash',query:''},{type:'slash',query:'h'},{type:'slash',query:'he'}]`, and Escape adds
    `{type:'slash-closed'}`.
  - `still draws every web chrome with chrome web`: the email toolbar is present.
- [ ] **Step 2: Run** `CI=true pnpm nx run @zeroxsolutions/ui:test -- --run editor/native`. Expected: FAIL, the
      `chrome` prop is not known.
- [ ] **Step 3: Implement** the prop. In `'host'` mode each editor skips its chrome and calls `onChromeRequest`
      where it would open the slash menu. The slash decoration stays in the content.
- [ ] **Step 4: Run.** Expected: PASS, and `editor/profiles` stays green.
- [ ] **Step 5: Commit** `feat(ui): let a host draw the editors' chrome`.

### Task A2: The content bridge

**Files:**

- Create: `packages/ui/registry/bases/base-ui/editor/native/content-bridge.ts`, `chrome-commands.ts`
- Test: `.../editor/native/content-bridge.browser.spec.tsx`

**Interfaces:**

- Consumes: `IEditor` (`can`, `run`, `isActive`, `getSelection`, `getJSON`, `onChange`, `onSelectionUpdate`) and
  A1's `ChromeCommand`.
- Produces:
  - `interface ContentSnapshot { revision: number; doc: DocJSON; selection: EditorSelection; focused: boolean; active: Record<string, boolean>; can: Record<string, boolean> }`.
    Later tasks add `layout`, `blockMenu`, `slashItems`, `presets`, `uploads`, `problems`, `blocks` and `body`.
  - `interface ChromeCommandSpec { key: string; name: string; args?(editor: IEditor): unknown }`, and
    `CHROME_COMMANDS: readonly ChromeCommandSpec[]` (marks, `setTextAlign:<align>`, `setParagraphSize:<size>`,
    block types, `undo`, `redo`). `snapshot.can[key] = editor.can(name, args?.(editor))`.
  - `createContentBridge(editor: IEditor, emit: (snapshot: ContentSnapshot) => void, frame?: (callback: () => void) => void): ContentBridge`.
  - `interface ContentBridge { run(command: ChromeCommand): boolean; applyValue(value: DocJSON, echoOf: number | null): void; dispose(): void }`.

- [ ] **Step 1: Write the failing specs** against a real `createDocumentEditor`, typing with `userEvent`:
  - `sends one snapshot per frame however many transactions it holds`: typing `abc` inside one held frame
    produces one emit whose `doc` text is `abc`.
  - `reports what each chrome command can do at the caret`: in a heading, `can['setParagraphSize:lead']` is
    false, and in a paragraph it is true.
  - `runs a command by name and reports the result`: `run({name:'toggleBold'})` makes the next snapshot's
    `active.bold` true.
  - `undoes and redoes as commands`.
  - `ignores a value that echoes a snapshot it sent, even an older one`: after snapshots r1 and r2,
    `applyValue(r1.doc, r1.revision)` leaves the doc and the selection unchanged.
  - `replaces the document with a host value that differs`: `applyValue(other, null)` makes the next snapshot's
    doc equal `other`.
- [ ] **Step 2: Run.** Expected: FAIL, the module does not exist.
- [ ] **Step 3: Implement.** Use `requestAnimationFrame` as the default `frame`, and `revision` as a counter per
      bridge.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): bridge the editor's state to a native host`.

### Task A3: The web closure, emitted for native

**Files:**

- Create: `packages/native-ui/src/build/web-closure.ts`, `web-closure.spec.ts`
- Modify: `packages/native-ui/tools/build-registry.mts`, `packages/native-ui/package.json` (`build-registry`
  inputs add `{workspaceRoot}/packages/ui/registry/bases/base-ui/**/*` and `packages/ui/registry/styles/*.css`)

**Interfaces:**

- Consumes: `styleMapOf(root, style)` and `styleSource(source, styleMap)` from
  `packages/ui/src/build/style-source.ts`. These are the web's own slot resolution, called rather than re-derived.
- Produces:
  - `webClosure(entries: readonly string[], uiRoot: string): { files: readonly string[]; packages: readonly string[] }`.
    It walks the `@/registry/bases/base-ui/...` and relative imports from the entries, and returns every
    reachable file and every bare package import (subpaths folded to their package).
  - `rewriteWebImports(source: string, file: string): string`. It maps `@/registry/bases/base-ui/<rest>` to
    `@/components/editor/web/<rest>`.
  - `WEB_ROOT = 'components/editor/web'`.

- [ ] **Step 1: Write the failing unit specs** over the real `packages/ui` tree:
  - `reaches every file the email editor imports`: the result holds `editor/profiles/email/email-editor.tsx`,
    `ui/button.tsx` and `lib/utils.ts`, and every file in it exists.
  - `lists the packages the closure imports`: the list holds `@tiptap/react` and
    `@zeroxsolutions/editor-core`, and holds no `react-native`.
  - `rewrites the web alias into the native item's folder`.
  - `leaves no cn- slot in a style's copy`: for each of the eight styles, no emitted file matches `\bcn-[a-z]`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, and in `build-registry.mts` write the closure of the entries
      (`editor/native/*.ts`, `document/react/{editor,viewer}.tsx`, `profiles/email/email-editor.tsx`,
      `profiles/sms/sms-editor.tsx`, `document/features/index.ts`) into each
      `dist/src/<engine>-<style>/components/editor/web/`. Leave `emitSource` alone: these files never pass through
      the native slot translation.
- [ ] **Step 4: Run** the spec, then `pnpm nx run @zeroxsolutions/native-ui:build-registry`. Expected: PASS, and
      each of the 16 trees holds `components/editor/web/profiles/email/email-editor.tsx`.
- [ ] **Step 5: Commit** `build(native-ui): emit the web editor beside the native items`.

### Task A4: The DOM content and a minimal Document Editor

**Files:**

- Create in `packages/native-ui/src/registry/`: `components/editor/editor-content.tsx` (`'use dom'`),
  `lib/editor-bridge.ts`, `components/editor/document-editor.tsx`, `lib/editor-bridge.spec.tsx`,
  `components/editor/document-editor.spec.tsx`
- Create: `packages/native-ui/src/examples/document-editor-demo.tsx`, `apps/native-preview-e2e/src/document-editor.spec.ts`
- Modify: `packages/native-ui/src/examples/index.ts`, and the `package.json` of both preview apps (add
  `react-dom`, the closure's packages, `expo-file-system`)

**Interfaces:**

- Consumes: A1 and A2.
- Produces:
  - `EditorContent` (default export, `'use dom'`). Props:
    - `{ kind: 'document' | 'email' | 'sms' | 'viewer'; value: JSONValue; echoOf: number | null; config: ContentConfig; theme: 'light' | 'dark' }`.
    - Top-level function props: `onSnapshot(snapshot: ContentSnapshot): void`, `onRequest(request: ChromeRequest): void`.
    - Imperative handle (`useDOMImperativeHandle`): `run(command: ChromeCommand)`.
    - Also `dom?: DOMProps`.
  - `useEditorBridge(): EditorBridge`, where
    `EditorBridge { contentRef; snapshot: ContentSnapshot | null; run(name: string, args?: JSONValue): void; can(key: string): boolean; isActive(key: string): boolean; request: ChromeRequest | null; dismissRequest(): void; contentProps }`.
  - `DocumentEditor({ content, editable, features, messages, label, onChange, onReady })`. `onChange` fires from
    the snapshot, and `onReady` receives `{ run, can }`.

- [ ] **Step 1: Write the failing specs:**
  - jest `editor-bridge.spec.tsx`. A fake content component records `run` calls and pushes snapshots through
    `onSnapshot`:
    - `reports a snapshot's document to onChange once per snapshot`;
    - `passes the revision of the snapshot whose document the host echoes`: the host sets `value` to the doc it
      was handed, and `contentProps.echoOf` equals that snapshot's revision;
    - `marks a host's new document as no echo`.
  - jest `document-editor.spec.tsx`: `names the content by its label`.
  - e2e `document-editor.spec.ts` over `openDemo(page, 'document-editor-demo')`:
    - `typing in the content reaches the host's onChange`: the demo's live word count reads `3 words` after typing
      `one two three`;
    - `typing fast in a controlled demo keeps every character`: `pressSequentially` of 200 characters with no
      delay, then the content's text equals them.
- [ ] **Step 2: Run** both. Expected: FAIL.
- [ ] **Step 3: Implement.** The DOM file renders the web `Editor` with `chrome='host'` and a `createContentBridge`
      started in `onReady`. The demo shows a word count from `onChange`.
- [ ] **Step 4: Run** the jest specs and the e2e spec. Expected: PASS.
- [ ] **Step 5: Device check.** Run `eas update` to the `vega` channel of the NativeWind project from a branch,
      open the QR in Expo Go on one iOS and one Android device, type in the demo, and confirm the content
      renders on `@expo/dom-webview` with no development build. Record the result in the PR. If it fails, stop
      and report to the owner, because Call 3 then needs a decision.
- [ ] **Step 6: Commit** `feat(native-ui): edit a document in a DOM component`.

## Phase B: the keyboard toolbar and the sheets

Tasks B1 and B2 run in parallel after A4.

### Task B1: The keyboard toolbar

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/keyboard-toolbar.tsx`, `keyboard-toolbar.spec.tsx`

**Interfaces:**

- Consumes: `EditorBridge`.
- Produces: `KeyboardToolbar({ bridge, messages, onOpen(panel: EditorPanelName) })`, where
  `EditorPanelName = 'block-type' | 'color' | 'link' | 'slash' | 'align'`. It is a `FloatingToolbar` of
  `Toggle`s and `Button`s that sits on `useAnimatedKeyboard().height`, or at the bottom safe-area inset when the
  keyboard is down.

- [ ] **Step 1: Write the failing component specs.** A fake `EditorBridge` records `run` calls and holds a
      snapshot:
  - `presses Bold to run toggleBold`: `userEvent.press(getByRole('button', { name: 'Bold' }))` records
    `[['toggleBold', undefined]]`.
  - `shows a mark active at the caret as pressed`: `active.bold` makes `aria-pressed` true (`toBeSelected` or the
    `accessibilityState` read).
  - `disables a command the caret cannot take`: `can.undo` false makes `toBeDisabled()`.
  - `opens the slash menu from its key`: `onOpen` is called with `'slash'`.
  - `names every control in the host's words`: with `messages.toolbar.bold = 'Gras'`, the button is found by
    `'Gras'`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Use reanimated's `useAnimatedKeyboard`, which works in Expo Go, so no new
      dependency. The order of the controls follows the spec's list.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Device check** on both platforms in Expo Go: with the keyboard up, the toolbar and the caret are
      both visible, and on a tablet the toolbar sticks to the bottom edge when the keyboard goes down.
- [ ] **Step 6: Commit** `feat(native-ui): ride the editor's toolbar above the keyboard`.

### Task B2: Panels that are sheets on a phone and popovers on a tablet; block type, align, colour, link

**Files:**

- Create in `packages/native-ui/src/registry/`: `hooks/use-editor-layout.ts`,
  `components/editor/editor-panel.tsx`, `block-type-panel.tsx`, `align-panel.tsx`, `color-panel.tsx`,
  `link-panel.tsx` (all under `components/editor/`), and their specs
- Modify: `packages/ui/.../editor/native/protocol.ts` (`{ type: 'link'; href: string | null }`) and
  `content-bridge.ts` (`active` gains `textColor:<token>` and `textBackground:<token>`)

**Interfaces:**

- Produces:
  - `useEditorLayout(): 'phone' | 'tablet'` (`useWindowDimensions().width >= 640`).
  - `EditorPanel({ open, onOpenChange, title, anchor, children })`: a bottom `Drawer` on a phone, a `Popover` on
    a tablet.
  - `ColorPanel({ bridge, messages })` runs `setTextColor` and `setTextBackground` with `{ token }` for the
    tokens `COLOR_TOKENS` exports from `@zeroxsolutions/editor-core`, plus `null` for none.
  - `LinkPanel({ bridge, messages, href })`.
  - `BlockTypePanel({ bridge, messages })` covers paragraph, the headings, the lists and the quote, plus Lead and
    Small (`setParagraphSize`). `AlignPanel({ bridge, messages })` runs `setTextAlign`. Both read their options
    from `CHROME_COMMANDS` keys, so a key the content cannot run shows as disabled.

- [ ] **Step 1: Write the failing specs:**
  - `opens as a dialog from the bottom on a phone` and `opens as a popover on a tablet`. Set the window width
    with jest-expo's `Dimensions` set, and assert the role and name of the dialog.
  - `keeps an open panel's state when the layout switches`: a typed URL stays after the width changes from 375
    to 1024.
  - `sets the text colour from a swatch named in the host's words` records
    `['setTextColor', { token: 'red' }]`.
  - `removes the colour with None`.
  - `turns the block into a heading and marks the current type as checked`.
  - `sets Lead and Small on a paragraph only`.
  - `aligns text by the host's words`.
  - `link: applies a typed address and refuses one that is not a web address`. The refusal message shows and
    nothing is run.
  - Browser spec in `chrome-host.browser.spec.tsx`: `asks the host for the link panel with the link at the caret`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, reusing the web's link address check from the closure rather than writing a second
      one.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): open the editor's panels as sheets or popovers`.

## Phase C: blocks, menus and layout

Tasks C1, C2 and C3 run in parallel after B2. Each adds one member to `ChromeRequest` and one field to
`ContentSnapshot`, so rebase on `protocol.ts` as you land.

### Task C1: The slash menu

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/slash-panel.tsx` and its spec
- Modify: `content-bridge.ts` (`slashItems: readonly MenuItemSnapshot[]`, plus a command `insertSlashItem`)

**Interfaces:**

- Produces: `interface MenuItemSnapshot { id: string; label: string; group?: string; keywords: readonly string[]; active?: boolean; can: boolean }`.

- [ ] **Step 1: Write the failing specs:**
  - Browser: `lists the slash items the features offer`. The ids equal those the web `SlashMenu` shows for the
    same features, read from that component's items, not from a list written here.
  - Browser: `inserts a slash item by id and removes the typed query`.
  - jest: `filters by the query the content sends`: query `tab` shows `Table` only.
  - jest: `runs insertSlashItem with the pressed item's id`.
  - jest: `closes when the content sends slash-closed`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): offer the slash menu as a native panel`.

### Task C2: The block menu, Move up and Move down

**Files:**

- Modify: `packages/editor-core/src/document/core/` (a `moveBlock` command, with spec),
  `packages/ui/.../document/react/editor-block-menu.tsx` (Move up and Move down items, with words in the
  block-menu messages), `protocol.ts` (`{ type: 'block-menu'; pos: number }`), `content-bridge.ts`
  (`blockMenu: readonly MenuItemSnapshot[]`, with `active` evaluated)
- Create: `packages/native-ui/src/registry/components/editor/block-menu-panel.tsx` and its spec

**Interfaces:**

- Produces: `moveBlock` with args `{ pos: number; direction: 'up' | 'down' }`. It is one undo step, and `can` is
  false at either end of its parent.

- [ ] **Step 1: Write the failing specs:**
  - editor-core: `moves a top-level block above its previous sibling`, `refuses to move the first block up`,
    `moves a block inside a column within its column only`, `is one undo step`.
  - ui browser: `the web block menu moves a block down`.
  - ui browser: `asks the host for the block menu on a long-press of the grip`. Use a touch pointer held for
    500ms with `hasTouch`, and assert the request `{type:'block-menu', pos}`.
  - jest: `lists the block's actions and runs the pressed one with its args`.
  - jest: `disables Move up on the first block`.
- [ ] **Step 2: Run** each. Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** in two parts: `feat(editor-core): move a block up or down`, then
      `feat(native-ui): open the block menu as a native panel`.

### Task C3: Layout controls and touch in the content

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/layout-panel.tsx` and its spec
- Modify: `protocol.ts` (`{ type: 'block-toolbar'; pos: number; kind: 'image' | 'columns' | 'table' | 'section' }`),
  `content-bridge.ts` (`layout: BlockLayoutAtCaret | null`, read with the web's `layoutProps(attrs)`), and the
  web `BlockToolbar` and `SectionToolbar`, which send that request in host mode
- Test: `apps/native-preview-e2e/src/editor-layout.spec.ts`

**Interfaces:**

- Produces:
  - `interface BlockLayoutAtCaret { pos: number; type: string; align?; width?: number | 'full'; columns?: { ratio: number[]; valign? }; table?: { columnWidths: number[] | null }; section?: { background?; padding?; width? } }`.
  - `LayoutPanel({ bridge, words })` runs `setBlockLayout`, `setColumnsLayout`, `setTableLayout`,
    `insertSection` and `setSectionLayout` with the args A2 lists for editor-core.

- [ ] **Step 1: Write the failing specs:**
  - jest: `sets an image's alignment`, `sets full width`, `sets a two-column ratio`, `resets table widths`,
    `sets a section's padding`. Each asserts the recorded command and args.
  - jest: `offers only what the block takes`: an option is disabled where the snapshot's `can` is false.
  - e2e (`hasTouch`, 375 wide): `a touch drag of an image's width handle sets its width in one undo step`. Tap
    Undo on the native toolbar and the width returns.
  - e2e: `selecting a table opens the layout panel as a sheet`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** Hit areas of 44pt or more go in the content CSS
      (Task F1), and their size is checked by screenshot, not here. **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): set a block's layout from native controls`.

## Phase D: presets and uploads

Tasks D1 and D2 run in parallel after B2.

### Task D1: Presets

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/presets-panel.tsx` and its spec
- Modify: `content-bridge.ts` (`presets: readonly { id: string; label: string; description: string; keywords: readonly string[]; can: boolean }[]`)

**Interfaces:**

- Produces: `PresetsPanel({ bridge, messages })`. Tapping a preset runs `insertPreset` with
  `{ id, level: 'top' }`. On a tablet in landscape it is a side panel beside the content, and on a phone it is an
  `EditorPanel`.

- [ ] **Step 1: Write the failing specs:**
  - Browser: `reports each preset with whether it fits at the caret`, read from the presets feature's own `can`.
  - jest: `inserts the tapped preset at the caret's top-level position`.
  - jest: `searches by keyword`.
  - e2e: `a preset tapped on a phone lands after the caret's top-level block`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): insert presets from a native panel`.

### Task D2: Uploads, pickers, paste and drop

**Files:**

- Create: `packages/native-ui/src/registry/lib/native-uploads.ts`,
  `components/editor/upload-panel.tsx`, and their specs; `packages/ui/.../editor/native/bridged-upload.ts` and
  its browser spec
- Modify: `packages/ui/.../document/uploads/upload-store.ts` (`start` takes `UploadSource`), `protocol.ts`
  (`{ type: 'upload'; pos: number; slot: string; accept: string }`), `editor-content.tsx` (function props
  `onUploadBegin` and `onUploadCancel`; handle methods `uploadProgress` and `uploadSettled`),
  `pnpm-workspace.yaml` (`expo-document-picker`, `expo-file-system` in `catalogs.expo`)

**Interfaces:**

- Produces:
  - `type NativeFile = { uri: string; name: string; mimeType: string; size: number }` and
    `type NativeUpload = (file: NativeFile, options: EditorUploadOptions) => Promise<{ url: string }>`.
  - `createNativeUploads(upload: NativeUpload, port: UploadPort): NativeUploads`, where
    `NativeUploads { begin(id: number, file: NativeFile | PastedFile): void; cancel(id: number): void }`, and
    `UploadPort { progress(id: number, fraction: number): void; settled(id: number, result: { url: string } | { error: string }): void }`.
    `PastedFile` is `{ name; mimeType; size; base64 }`, which `begin` writes to the app's cache with
    `expo-file-system` before uploading.
  - Web: `type UploadSource = File | { name: string; type: string; size: number; preview: string; uri: string }`.
  - Web: `bridgedUpload(port: { begin(id, source): void; cancel(id): void }): EditorUpload`. Progress and
    settlement come back through the handle, keyed by `id`.
  - `UploadPanel({ bridge, limits, messages })`: camera, library (`expo-image-picker`), and files
    (`expo-document-picker`).

- [ ] **Step 1: Write the failing specs:**
  - jest `native-uploads.spec.ts`, with a fake host upload that holds its promise:
    - `aborts the host's signal when the content cancels`;
    - `drops a settle that arrives after cancel`;
    - `reports progress clamped to 0..1`;
    - `writes a pasted file to the cache before uploading it`, with `expo-file-system` mocked at its boundary and
      the host handed a `file://` uri;
    - `refuses a pasted file over maxBytes before it crosses`, asserted on the DOM side in the browser spec
      instead, because the bytes must not leave the WebView.
  - jest `upload-panel.spec.tsx` (pickers mocked at their boundary):
    - `takes a photo from the library and hands it to the host as a native file`, with
      `{ uri, name, mimeType, size }` taken from the asset;
    - `a cancelled picker changes nothing`;
    - `shows the host's uploading words for a native file`.
  - Browser `bridged-upload.browser.spec.tsx`:
    - `lands the url the native side settles, in one undo step`;
    - `refuses a settled blob: address`;
    - `retry begins the same source again`;
    - `refuses a pasted file over maxBytes before it crosses`, where `port.begin` is never called.
  - e2e on the export: `an image chosen through the library picker uploads and lands`. Playwright's `filechooser`
    answers expo-image-picker's web input, and the demo's simulated upload answers a `https:` address.
- [ ] **Step 2: Run** each. Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Device check:** the camera, library and files pickers in Expo Go on both platforms. The local
      preview of a `file://` uri shows in the content.
- [ ] **Step 6: Commit** `feat(native-ui): upload from the device's pickers and pastes`.

## Phase E: the email and SMS editors and the preview

E2 and E3 run in parallel with each other and with Phase D, after B2. E1 follows D1, D2 and E2.

### Task E1: The email editor and its preview

**Files:**

- Create in `packages/native-ui/src/registry/components/editor/`: `email-editor.tsx`, `email-preview-frame.tsx`
  (`'use dom'`), and their specs
- Create: `packages/native-ui/src/examples/email-editor-demo.tsx`, `apps/native-preview-e2e/src/email-editor.spec.ts`
- Modify: `content-bridge.ts` (`blocks`, `problems`), `protocol.ts`
  (`{ type: 'address'; pos: number; slot: string; value: string }`); uses E2's `VariablePanel`

**Interfaces:**

- Produces:
  - `EmailEditor(props: NativeEmailEditorProps)`. The props are the web's `EmailEditorProps`, minus
    `features`/`blocks` (host file) and `renderBlockAdornment`, with `upload: NativeUpload`.
  - `EmailPreviewFrame({ html: string; title: string })`: an `<iframe sandbox="allow-scripts" srcDoc>`, as the web
    preview draws.
  - The preview is beside the content on a tablet and behind a `Tabs` Edit/Preview on a phone.

- [ ] **Step 1: Write the failing specs:**
  - jest: `reports each edit as email blocks`.
  - jest: `reports the profile's problems to onValidate`.
  - jest: `a profile crosses the bridge and validates as the original does`. Build
    `emailProfile({ variables })`, round-trip it through `JSON.parse(JSON.stringify(...))`, and `validate` a
    fixed document with both; the problems are equal.
  - jest: `renders the preview from the host's renderer` (`html` reaches the frame).
  - jest: `read only shows no toolbar and no panel opens`.
  - Browser: `locked structure refuses the slash menu and the block menu`. No `slash` or `block-menu` request is
    sent, and `can.moveBlock` is false.
  - jest: `offers the email profile's variables when the content asks`.
  - jest: `shows the preview behind a tab on a phone and beside the editor on a tablet`, asserting the role of
    tab or the absence of tabs.
  - e2e:
    - `an email written on native opens unchanged in the web editor`. Read the demo's blocks, mount them in the
      web `EmailEditor` page of the registry site, and compare `getJSON()`.
    - `a French host sees French in the toolbar, the sheets and an upload`.
    - `editing an address field opens a native sheet`.
    - one unhappy-path spec, `refused inputs answer with the email's own messages`: an `http:` image address, a
      too-large file, and a missing required block.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): edit and preview an email natively`.

### Task E2: The SMS editor

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/sms-editor.tsx`, `sms-meter.tsx`, and their specs;
  `src/examples/sms-editor-demo.tsx`; `apps/native-preview-e2e/src/sms-editor.spec.ts`
- Create: `packages/native-ui/src/registry/components/editor/variable-panel.tsx` and its spec, which E1 uses as
  well
- Modify: `content-bridge.ts` (`body: string`, `variables`), `protocol.ts` (`{ type: 'variable'; query: string }`)

**Interfaces:**

- Produces: `SmsEditor(props)`, with the web's `SmsEditorProps`. `SmsMeter({ body, profile, messages })` reads
  `measureSmsBody(body)` from `@zeroxsolutions/editor-core/profiles/index`.

- [ ] **Step 1: Write the failing specs:**
  - jest: `counts units and segments as the web meter does`. Use bodies at 160 GSM-7 characters, 161 GSM-7
    characters, and 70 UCS-2 characters, and compare with the web `SmsMeter`'s readout for the same bodies,
    computed through editor-core.
  - jest: `announces going over maxSegments`.
  - jest: `inserts the variable picked from the panel the content asked for`, which records `insertVariable`
    with the picked key from the profile's variables.
  - e2e: `typing past one segment updates the native counter`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): edit an SMS with a native counter`.

### Task E3: The Viewer

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/document-viewer.tsx` and its spec; a
  `document-viewer` section in `document-editor-demo.tsx`

**Interfaces:**

- Produces: `DocumentViewer({ doc: DocJSON; features?: readonly string[]; theme })`. It is `EditorContent` with
  `kind: 'viewer'` and `dom={{ matchContents: true }}`, so its height follows the document.

- [ ] **Step 1: Write the failing e2e** `the viewer shows the document the editor saved, read only`. The text is
      present and no textbox exists.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): show a document read only`.

## Phase F: the registry items and the content CSS

F1 can start any time after A3. F2 follows Phase E.

### Task F1: The content CSS, compiled per style

**Files:**

- Create: `packages/native-ui/src/build/content-css.ts`, `content-css.spec.ts`
- Modify: `build-registry.mts` (write `components/editor/web/content.css` per style), `editor-content.tsx`
  (`import './web/content.css'`, with `theme` toggling `.dark` on the content root without a reload),
  `packages/native-ui/package.json` (devDependencies `tailwindcss` and `@tailwindcss/postcss` from the catalog)

**Interfaces:**

- Produces: `compileContentCss(style: Style, closureRoot: string): Promise<string>`. It runs Tailwind 4 over the
  closure for one style, with `packages/ui/registry/bases/base-ui/editor/styles.css`, the style's sheet and the
  neutral theme, light and dark.

- [ ] **Step 1: Write the failing specs:**
  - `scopes every rule to the content root`: no selector in the output starts at `html`, `body` or `*` outside
    the root. This keeps the export page's React Native Web styles unchanged.
  - `differs between two styles`: the vega and lyra outputs are not equal.
  - `carries the dark theme`: the output holds a `.dark` rule.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement**, reading `@tailwindcss/postcss`'s docs first.
      **Step 4: Run.** Expected: PASS. The look itself is checked by Task G3.
- [ ] **Step 5: Commit** `build(native-ui): compile the editor content's CSS per style`.

### Task F2: The registry items in both engines

**Files:**

- Modify: `packages/native-ui/registry.json`, `src/build/web-twins.spec.ts`, `tools/build-registry.mts` (each
  editor item's `files` gain the closure under `~/components/editor/web/`, and its `dependencies` gain the
  closure's packages, versioned from `packages/ui/package.json`)
- Create: `packages/native-ui/src/registry/components/editor/content-features.ts` (the host-owned file)

**Interfaces:**

- Produces these items:
  - `editor-content`: the DOM file, the closure, `content.css`, `content-features.ts`, and the bridge lib.
  - `editor-chrome`: toolbar, panels and uploads.
  - `document-editor` (with the Viewer), `email-editor`, `sms-editor`, `editor-layout`.
  - Dependencies: `react-dom`, `expo-image-picker`, `expo-document-picker`, `expo-file-system`, and the
    closure's packages.

- [ ] **Step 1: Write the failing specs:**
  - In `web-twins.spec.ts`, move `document-editor`, `email-editor`, `sms-editor` and `editor-layout` out of
    `NOT_PORTED`/`PENDING`. The existing `ports every web item` and `writes the zui slots its web twin writes`
    then fail until the items exist. Each slot the twin writes and the native chrome does not draw is named in
    `UNDRAWN_SLOTS` with the reason "drawn inside the content by the web item it runs". The other `editor-*`
    entries keep `NOT_PORTED`, with that reason.
  - New `src/build/editor-items.spec.ts`:
    - `every package the closure imports is a dependency of editor-content`, read off `webClosure`;
    - `no editor item writes a file the native ui items write`: no `files[].target` collides with another
      item's.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement**, then run
      `pnpm nx run @zeroxsolutions/native-ui:build-registry`, which runs `shadcn registry validate` per engine and
      style. **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Install check.** In a scratch Expo app outside the repo, run `shadcn add` of `email-editor` from
      `dist/r/styles/nativewind-vega` and again from `uniwind-vega`, answering no to every overwrite. Confirm that
      no existing file is offered for overwrite and that the app bundles for iOS. Report the result.
- [ ] **Step 6: Commit** `feat(native-ui): publish the native editors in both engines`.

## Phase G: docs, demos, e2e and visual coverage

G1, G2 and G3 run in parallel after F2. G4 follows G1.

### Task G1: Docs pages and demos

**Files:**

- Create: `packages/native-ui-docs-web/content/native/components/{document-editor,email-editor,sms-editor}.mdx`,
  and `packages/native-ui/src/examples/editor-demo-content.ts` with its spec
- Modify: `content/native/components/meta.json`

**Interfaces:**

- Consumes: the `<NativePreview name="<item>-demo" />` and `<InstallCommand name="<item>" />` sections, as sibling
  pages write them (Usage, API reference, Differences from upstream).

- [ ] **Step 1: Write the failing spec** `the native demos open the web demos' documents`. The documents in
      `editor-demo-content.ts` equal the web demos' content exports. The web demos own that list, so this spec
      guards against drift.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Write** the pages and the shared content. Each page documents
      `upload`'s native file, `features` by name, `content-features.ts`, and the phone and tablet layouts.
      **Step 4: Run** the spec and `native-source.spec.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `docs(native-ui): document the native editors`.

### Task G2: e2e over both preview exports

**Files:**

- Modify: `apps/native-preview-uniwind/package.json` (a `serve-static` target on port 8791),
  `apps/native-preview-e2e/playwright.config.mts` (an engine dimension, with base URLs `/native-preview/` and
  `/native-preview-uniwind/`), `apps/native-preview-e2e/package.json` (`e2e` depends on both `export` targets),
  `src/test/preview.ts` (`openDemo` takes the engine)

- [ ] **Step 1: Run** the editor specs (`document-editor`, `editor-layout`, `email-editor`, `sms-editor`) against
      the Uniwind export. Expected: FAIL, because no server serves it.
- [ ] **Step 2: Wire the server and the projects.** **Step 3: Run** them with the cache skipped. Expected: PASS
      on both engines in chromium, firefox and webkit.
- [ ] **Step 4: Commit** `test(native-preview): run the editor e2e on both engines`.

### Task G3: The native visual suite

**Files:**

- Create: `apps/native-preview-e2e/playwright.visual.config.mts`, `src/visual/editors.visual.ts`, and
  `apps/native-preview-e2e/visual-baselines/`
- Modify: `apps/native-preview-e2e/package.json` (a `test-visual` target), `.gitattributes`
  (`apps/native-preview-e2e/visual-baselines/**/*.png filter=lfs diff=lfs merge=lfs -text`)

**Interfaces:**

- Produces: screens for each editor demo, the keyboard toolbar, each panel open, an upload in flight, and the
  email preview. Each is captured in 8 styles x light and dark x 375 and 1024 wide, with Playwright
  `toHaveScreenshot` at the tolerance `packages/ui`'s suite counts (every differing pixel). External hosts are
  answered with the same stand-in image and font that `vitest.visual.config.mts` uses.

- [ ] **Step 1: Run** `CI=true pnpm nx run @zeroxsolutions/native-preview-e2e:test-visual`. Expected: FAIL, with no
      references.
- [ ] **Step 2: Write the references** on Linux in the container that `packages/ui`'s `test-visual-linux` uses,
      look at every one, and commit them through LFS.
- [ ] **Step 3: Run** again. Expected: PASS. Then change one slot in `style-lyra.css` locally and check that the
      lyra captures go red, before reverting it.
- [ ] **Step 4: Commit** `test(native-preview): capture the native editors' look`.

### Task G4: The docs site shows the demos

**Files:**

- Modify: `apps/registry-native-ui-docs-zone-e2e/src/native-component-demos.spec.ts`

- [ ] **Step 1: Write the failing case** `each editor page's demo holds an editable content named by its label`,
      for each of the three pages at `/native/components/nativewind/<item>`, reached with `inside(page, '<Item> demo')`.
- [ ] **Step 2: Run.** Expected: FAIL until G1's pages are built. **Step 3: Run** after
      `wrangler:build`. Expected: PASS.
- [ ] **Step 4: Commit** `test(native-docs): reach the editors' demos on their pages`.

## Open risks

- **CSS in a DOM component under NativeWind's Metro.** `withNativeWind` processes CSS, and Task A4's export
  shows whether `content.css` passes through it untouched. If it does not, `metro.config.js` excludes
  `components/editor/web/**` from NativeWind's input.
- **A local preview from `file://` inside `@expo/dom-webview`.** The content may not load a cache uri from its
  origin. Task D2's device check decides. If it fails, the preview crosses as a downscaled data address held in
  the upload store only, and never in the document.
- **Base64 over the bridge for a pasted image.** A large paste is slow, so `maxBytes` is checked before
  encoding. Without a host cap, the cost is the time to cross, measured in Task D2's device check.
- **The host's Tailwind scanning `components/editor/web/`.** Uniwind's Tailwind 4 may generate unused utilities
  for the web sources, and NativeWind's Tailwind 3 may warn on v4 syntax. Task F2's install check shows which.
  The fix is a `@source not` or a `content` exclusion that the docs page tells the host to add.
- **Keyboard tracking inside a WebView on Android.** `useAnimatedKeyboard` can report height late when the
  WebView holds focus. Task B1's device check decides. If it fails, `react-native-keyboard-controller` 1.22.7
  (in `bundledNativeModules.json`) is the fallback, after confirming that Expo Go carries it.
