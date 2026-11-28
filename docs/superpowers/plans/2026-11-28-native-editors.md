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

**Order:** tasks run one at a time, in this order: A1, A2, A3, A4, F1, B1, B2, B3, B4, C1, C2, C3, D1, D2, E2,
E1, E3, F2, G1, G2, G3, G4. Each task starts from the commit the one before it landed.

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
   DOM content imports (Task A4 creates it, Task F2 registers it in the item). Function messages are evaluated on
   the native side, which holds every argument they take (file names, the host's limits), and they cross as
   strings.
4. **Move up / Move down do not exist on the web.** The web block menu has no move items and editor-core has no
   move command; blocks move by drag only. The spec's non-goal sends a missing feature to the web first, so Task C2
   adds `moveBlock` to editor-core and to the web block menu before native uses it.
5. **No native visual suite exists.** The only `test-visual` target is `packages/ui`'s vitest suite. No native
   project has screenshots, and `native-preview-e2e` covers the NativeWind export only. Task G3 adds the suite,
   and Task G2 adds the Uniwind export to the e2e run (Call 6).
6. **Call 5's echo rule resets the caret under fast typing.** Call 5 applies a `value` "only when it differs from
   the last document emitted". A host that echoes `value` through state renders r1's document after the content
   has already emitted r2, and r1 differs from r2, so Call 5 would replace the document with an older one and move
   the caret, which is what Call 5 exists to prevent. Correction: a `value` is applied only when it is not an echo
   of any snapshot the content sent, older ones included. The native side recognises an echo by object identity
   (the exact document object it handed to `onChange`) and passes that snapshot's revision as `echoOf`. So a host
   that restores an older emitted document by passing that same object back is treated as an echo, and nothing
   changes. To restore one, the host passes a copy (`structuredClone(doc)`), which is not an echo and replaces the
   document. The docs pages say so (Task G1).

## Global Constraints

- Expo SDK 58: `expo@58.0.16`, `react-native@0.88.0`. DOM components use the default `@expo/dom-webview`, and no
  file sets `useExpoDOMWebView`.
- What a host passes matches the web. The Document Editor takes the web `EditorProps`: `content` (the initial
  document only, as on the web), `editable`, `onChange(delta: Delta)` with each step-sized delta as on the web,
  `features` (by name), `onReady`, `blockMenuLabel` and `gripLabel`. It has no `messages` and no `value`, as on
  the web. `EmailEditor` and `SmsEditor` take the web's props (`profile`, `value`, `label`, `messages`,
  `readOnly`, `presets`, `required`, `structure`, `uploadLimits`, `onChange(value)`, `onBlur`, `onValidate`, and
  for email `renderer`, `previewInput` and `sender`). `upload` is
  `(file: { uri: string; name: string; mimeType: string; size: number }, options: { signal: AbortSignal; onProgress(fraction: number): void }) => Promise<{ url: string }>`.
- A document, an email and an SMS saved on native open on the web with the same `getJSON()`, and the reverse holds
  too. No block, mark or layout value exists on one side only.
- The chrome uses only native-ui parts and their slots, in all eight styles (`vega nova maia lyra mira luma sera
  rhea`). With `chrome: 'host'`, the content draws none of the web's toolbars, popovers or menus.
- The host's style and theme cross the bridge as `EditorContent`'s `style` and `theme` props and switch without a
  reload. The content CSS of each style applies only under that style's content root, because the web export
  loads all eight styles' sheets into one page.
- No popover, toolbar or caret sits behind the keyboard. Touch targets in the content are at least 44pt, authored
  in the web editor's `styles.css`.
- Phone layout below a 640px window width, tablet layout at 640px and wider (the web's 40rem). This does not use
  `useIsMobile` (768). Panels are sheets on a phone and popovers anchored to the block on a tablet. What the web
  shows beside the editor (the presets panel, the email preview) is beside it only on a tablet in landscape
  (`width > height`); a portrait tablet shows it as a phone does.
- The content sends at most one snapshot per animation frame, and `onChange` fires at most once per frame. A
  `value` is applied only when it is not an echo of a snapshot the content sent, older ones included.
- No `blob:` or `data:` address reaches the document, `onChange` or the email render.
- Chrome strings come from `messages` under the web's `ProfileEditorMessages` keys, which are top level
  (`messages.bold`, `messages.link`), with English defaults. The Document Editor's chrome shows the English
  defaults, because the web Document Editor takes no `messages`.
- Every item works in both engines (`nativewind`, `uniwind`) and both preview apps (`native-preview`,
  `native-preview-uniwind`).
- Tests use real input: `userEvent.setup().press/type` in jest-expo, Playwright input in a browser. No spec asserts
  a class name or a measured style, because appearance belongs to Task G3's screenshots. Content behaviour, and
  anything drawn inside a `'use dom'` component, is asserted in a real browser (vitest browser in `packages/ui`,
  Playwright over the export), because jest replaces a DOM component with a WebView proxy. Every test is run red
  before its code is written. A native module with no JS test instance (`expo-image-picker`,
  `expo-document-picker`, `expo-file-system`) is replaced with `jest.mock` at its module boundary, as
  `avatar-picker.spec.tsx` does.
- Checks go through nx: `CI=true pnpm nx run @zeroxsolutions/native-ui:test -- <path> -t '<name>'`,
  `CI=true pnpm nx run @zeroxsolutions/ui:test -- --run <path>`,
  `CI=true pnpm nx run @zeroxsolutions/editor-core:test -- --run <path>`,
  `CI=true pnpm nx run @zeroxsolutions/native-preview-e2e:e2e -- <spec>`. Jest resolves `@/` to
  `dist/src/nativewind-vega`, so run `pnpm nx run @zeroxsolutions/native-ui:build-registry` after a change under
  `packages/ui` and before a native spec that imports it. Push, and let the pre-push hook and CI run the full gate.
- Dependencies: `expo-document-picker` and `expo-file-system` join `catalogs.expo` in `pnpm-workspace.yaml`, at
  the versions in `expo/bundledNativeModules.json`, in Task D2, which first uses them. Each web package the preview
  apps now import (Tiptap, CodeMirror, `katex`, `motion` and others) moves to the catalog in Task A4, which adds
  its second declarer.
- Commits: Conventional Commits, header of 72 characters or fewer, plain ASCII, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Stage by path only. Never stage
  `apps/native-preview-uniwind/uniwind-types.d.ts` or `apps/registry-editor-docs-zone/next-env.d.ts`. Never use a
  bare `git stash`.
- Waits in tests are conditions (`waitFor`, `expect.poll`, a locator), never timers. An assertion that waits on a
  WebView or a DOM component starting cold carries its own deadline (`DRAWN` in `apps/native-preview-e2e`).

## Review Focus

1. **A host echoing `value` through state while the author types fast.** The caret stays put and no keystroke is
   lost, because an echo of an older snapshot is never applied. Test: Task A2 `ignores a value that echoes a
   snapshot it sent, even an older one`. e2e: Task E2 `typing fast while the host echoes value keeps every
   character`.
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
   with `tooLarge` in the host's words. Test: Task D2 browser `refuses a pasted file over maxBytes before it
   crosses`.

---

## Phase A: the bridge, the content and a minimal host

Phase A ends with Task F1, the content CSS, because Phase D and every later task edits `editor-content.tsx`.

### Task A1: The web editors draw content only for a host

**Files:**

- Create: `packages/ui/registry/bases/base-ui/editor/native/protocol.ts`, `native/request-rect.ts`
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
    - `interface ContentRect { x: number; y: number; width: number; height: number }`, in WebView coordinates.
    - `type ChromeRequest = { type: 'slash'; query: string; rect: ContentRect } | { type: 'slash-closed' }`.
      Tasks B2 and B4 add members; every member that opens a panel carries a `rect`.
    - `interface ChromeCommand { name: string; args?: JSONValue }`. `JSONValue` is re-declared there to match
      `expo/dom`'s.
  - In `request-rect.ts`: `caretRectOf(editor: IEditor): ContentRect | null` (from `IEditor.caretRect()`) and
    `blockRectOf(editor: IEditor, pos: number): ContentRect | null` (the block's DOM rect). Every request sender
    uses these.

- [ ] **Step 1: Write the failing browser specs.** Each spec renders the real editor and types with
      `userEvent`:
  - `draws no toolbar, bubble menu or block menu with chrome host`: `queryByRole('toolbar')`, a menu, and
    `queryByRole('tab', { name: 'Preview' })` are all null for email; `getByRole('textbox', { name: label })` is
    present.
  - `asks the host for the slash menu as the author types`: typing `/he` leads to requests whose `type` and
    `query` are `slash ''`, `slash 'h'`, `slash 'he'`, each with a `rect`, and Escape adds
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
  - `interface ContentSnapshot { revision: number; doc: DocJSON; deltas: readonly Delta[]; selection: EditorSelection; focused: boolean; active: Record<string, boolean>; can: Record<string, boolean> }`.
    `deltas` holds every delta `IEditor.onChange` delivered since the previous snapshot, in order. Task B4 adds
    the remaining fields.
  - `interface ChromeCommandSpec { key: string; name: string; args?(editor: IEditor): unknown }`, and
    `CHROME_COMMANDS: readonly ChromeCommandSpec[]` (marks, `setTextAlign:<align>`, `setParagraphSize:<size>`,
    block types, `undo`, `redo`). `snapshot.can[key] = editor.can(name, args?.(editor))`.
  - `createContentBridge(editor: IEditor, emit: (snapshot: ContentSnapshot) => void, frame?: (callback: () => void) => void): ContentBridge`.
  - `interface ContentBridge { run(command: ChromeCommand): boolean; applyValue(value: DocJSON, echoOf: number | null): void; dispose(): void }`.
    `applyValue` does nothing when `echoOf` is not null.

- [ ] **Step 1: Write the failing specs** against a real `createDocumentEditor`, typing with `userEvent`:
  - `sends one snapshot per frame however many transactions it holds`: typing `abc` inside one held frame
    produces one emit whose `doc` text is `abc`.
  - `carries every delta of the frame`: in that emit, `deltas` equal, in order, the deltas `IEditor.onChange`
    delivered while the frame was held, and a selection-only frame carries none.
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
  - Per emitted tree, `components/editor/web/content-style.ts` exporting `CONTENT_STYLE`, the tree's style name,
    which Task A4 passes to the content as `style`.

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
      `profiles/sms/sms-editor.tsx`, `document/features/index.ts`) and `content-style.ts` into each
      `dist/src/<engine>-<style>/components/editor/web/`. Leave `emitSource` alone: these files never pass through
      the native slot translation.
- [ ] **Step 4: Run** the spec, then `pnpm nx run @zeroxsolutions/native-ui:build-registry`. Expected: PASS, and
      each of the 16 trees holds `components/editor/web/profiles/email/email-editor.tsx` and a `content-style.ts`
      naming its style.
- [ ] **Step 5: Commit** `build(native-ui): emit the web editor beside the native items`.

### Task A4: The DOM content and a minimal Document Editor

**Files:**

- Create in `packages/native-ui/src/registry/`: `components/editor/editor-content.tsx` (`'use dom'`),
  `components/editor/content-features.ts` (the host-owned file the DOM content imports), `lib/editor-bridge.ts`,
  `components/editor/document-editor.tsx`, `lib/editor-bridge.spec.tsx`
- Create: `packages/native-ui/src/examples/document-editor-demo.tsx`, `apps/native-preview-e2e/src/document-editor.spec.ts`
- Modify: `packages/native-ui/src/examples/index.ts`, the `package.json` of both preview apps (add `react-dom`
  and the closure's packages), and `pnpm-workspace.yaml` (each closure package these add a second declarer of
  moves to the catalog, and both declarers read `catalog:`)

**Interfaces:**

- Consumes: A1, A2, and A3's `CONTENT_STYLE`.
- Produces:
  - `EditorContent` (default export, `'use dom'`). Props:
    - `{ kind: 'document' | 'email' | 'sms' | 'viewer'; value: JSONValue; echoOf: number | null; config: ContentConfig; style: string; theme: 'light' | 'dark' }`.
      For `'document'`, `value` is the initial content only.
    - Top-level function props: `onSnapshot(snapshot: ContentSnapshot): void`, `onRequest(request: ChromeRequest): void`.
    - Imperative handle (`useDOMImperativeHandle`): `run(command: ChromeCommand)`.
    - Also `dom?: DOMProps`.
  - `content-features.ts`: `export const contentFeatures: EditorFeature[] = []`, merged after the named standard
    features.
  - `useEditorBridge(options: { value?: JSONValue; initial?: JSONValue }): EditorBridge`, where
    `EditorBridge { contentRef; snapshot: ContentSnapshot | null; run(name: string, args?: JSONValue): void; can(key: string): boolean; isActive(key: string): boolean; request: ChromeRequest | null; dismissRequest(): void; contentProps }`.
    `initial` is sent once as `value` and never applied again. `contentProps` holds `value`, `echoOf`, `style`
    (`CONTENT_STYLE`), `theme` (the app's colour scheme), `onSnapshot` and `onRequest`. `echoOf` is the revision of the snapshot whose document object is `value`, and
    null for any other object.
  - `DocumentEditor({ content, editable, features, onChange, onReady, blockMenuLabel, gripLabel })`. `onChange`
    receives each delta of each snapshot's `deltas`, and `onReady` receives
    `{ run, can, getJSON(): DocJSON | null }`, where `getJSON` returns the last snapshot's document.

- [ ] **Step 1: Write the failing specs:**
  - jest `editor-bridge.spec.tsx`. A fake content component records `run` calls and pushes snapshots through
    `onSnapshot`:
    - `hands a snapshot's deltas to onChange once per snapshot`, and a snapshot with no deltas calls nothing;
    - `passes the revision of the snapshot whose document the host echoes`: a test host sets `value` to the doc
      object it was handed, and `contentProps.echoOf` equals that snapshot's revision;
    - `marks a host's new document as no echo`, including a `structuredClone` of an emitted one.
  - e2e `document-editor.spec.ts` over `openDemo(page, 'document-editor-demo')`:
    - `typing in the content reaches the host's onChange`: the demo counts the words of `getJSON()` on each
      `onChange`, and reads `3 words` after typing `one two three` into `getByRole('textbox')`.
- [ ] **Step 2: Run** both. Expected: FAIL.
- [ ] **Step 3: Implement.** The DOM file renders the web `Editor` with `chrome='host'`, the named features plus
      `contentFeatures`, and a `createContentBridge` started in `onReady`. The demo shows the word count and a
      Save button that writes `getJSON()` into a read-only text, which later e2e specs read.
- [ ] **Step 4: Run** the jest specs and the e2e spec. Expected: PASS.
- [ ] **Step 5: Device check.** Run `eas update` to the `vega` channel of the NativeWind project from a branch,
      open the QR in Expo Go on one iOS and one Android device, type in the demo, and confirm the content
      renders on `@expo/dom-webview` with no development build. Record the result in the PR. If it fails, stop
      and report to the owner, because Call 3 then needs a decision.
- [ ] **Step 6: Commit** `feat(native-ui): edit a document in a DOM component`.

### Task F1: The content CSS, compiled per style

**Files:**

- Create: `packages/native-ui/src/build/content-css.ts`, `content-css.spec.ts`
- Modify: `build-registry.mts` (write `components/editor/web/content.css` per style), `editor-content.tsx`
  (`import './web/content.css'`; the content root carries `style-<style>`, and `theme` toggles `.dark` on it
  without a reload), `packages/native-ui/package.json` (devDependencies `tailwindcss` and `@tailwindcss/postcss`
  from the catalog)

**Interfaces:**

- Consumes: A4's `style` and `theme` props.
- Produces: `compileContentCss(style: Style, closureRoot: string): Promise<string>`. It runs Tailwind 4 over the
  closure for one style, with `packages/ui/registry/bases/base-ui/editor/styles.css`, the style's sheet and the
  neutral theme, light and dark, and scopes every rule under `.style-<style>`.

- [ ] **Step 1: Write the failing specs:**
  - `keeps each style's rules on its own root`: compile vega and lyra; no rule of the vega output matches an
    element under a `.style-lyra` root, and the reverse.
  - `reaches nothing outside the content root`: no selector in the output starts at `html`, `body` or `*`
    outside the root. This keeps the export page's React Native Web styles unchanged.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement**, reading `@tailwindcss/postcss`'s docs first.
      **Step 4: Run.** Expected: PASS. The look itself, per style and theme, is checked by Task G3.
- [ ] **Step 5: Export check.** Export the NativeWind preview and confirm `content.css` reaches the content
      unchanged by `withNativeWind` (the first open risk). If it does not, exclude `components/editor/web/**` from
      NativeWind's input in `metro.config.js` in this task.
- [ ] **Step 6: Commit** `build(native-ui): compile the editor content's CSS per style`.

## Phase B: the keyboard toolbar, the sheets and the protocol

### Task B1: The keyboard toolbar

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/keyboard-toolbar.tsx`, `keyboard-toolbar.spec.tsx`

**Interfaces:**

- Consumes: `EditorBridge`.
- Produces: `KeyboardToolbar({ bridge, messages, onOpen(panel: EditorPanelName) })`, where
  `messages: Partial<ProfileEditorMessages>` and
  `EditorPanelName = 'block-type' | 'color' | 'link' | 'slash' | 'align'`. It is a `FloatingToolbar` of
  `Toggle`s and `Button`s that sits on `useAnimatedKeyboard().height`, or at the bottom safe-area inset when the
  keyboard is down.

- [ ] **Step 1: Write the failing component specs.** A fake `EditorBridge` records `run` calls and holds a
      snapshot:
  - `presses Bold to run toggleBold`: `userEvent.press(getByRole('button', { name: 'Bold' }))` records
    `[['toggleBold', undefined]]`.
  - `shows a mark active at the caret as pressed`: `active.bold` makes the Bold toggle `toBeSelected()`.
  - `disables a command the caret cannot take`: `can.undo` false makes `toBeDisabled()`.
  - `opens the slash menu from its key`: `onOpen` is called with `'slash'`.
  - `names every control in the host's words`: with `messages.bold = 'Gras'`, the button is found by `'Gras'`.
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
- Modify: `packages/ui/.../editor/native/protocol.ts` (`{ type: 'link'; href: string | null; rect: ContentRect }`),
  `content-bridge.ts` (`active` gains `textColor:<token>` and `textBackground:<token>`), the web link UI that
  sends `link` in host mode (`document/features/link/link.tsx`, `profiles/email/email-link-popover.tsx`), and
  `.../editor/native/chrome-host.browser.spec.tsx`

**Interfaces:**

- Produces:
  - `useEditorLayout(): { size: 'phone' | 'tablet'; sideBySide: boolean }`. `size` is `'tablet'` at
    `useWindowDimensions().width >= 640`; `sideBySide` is true on a tablet with `width > height`.
  - `EditorPanel({ open, onOpenChange, title, anchor: ContentRect | null, children })`: a bottom `Drawer` on a
    phone, a `Popover` at `anchor` (window coordinates) on a tablet.
  - `ColorPanel({ bridge, messages })` runs `setTextColor` and `setTextBackground` with `{ token }` for the
    tokens `COLOR_TOKENS` exports from `@zeroxsolutions/editor-core`, plus `null` for none.
  - `LinkPanel({ bridge, messages, href })`.
  - `BlockTypePanel({ bridge, messages })` covers paragraph, the headings, the lists and the quote, plus Lead and
    Small (`setParagraphSize`). `AlignPanel({ bridge, messages })` runs `setTextAlign`. Both read their options
    from `CHROME_COMMANDS` keys, so a key the content cannot run shows as disabled.

- [ ] **Step 1: Write the failing specs:**
  - `opens as a dialog from the bottom on a phone` and `opens as a popover on a tablet`. Set the window size
    with jest-expo's `Dimensions` set, and assert the role and name of the dialog.
  - `puts panels side by side only on a landscape tablet`: `sideBySide` is false at 375x812 and 768x1024, and
    true at 1024x768.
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
  - Browser, in `chrome-host.browser.spec.tsx`: `asks the host for the link panel with the link at the caret`,
    with a `rect`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, reusing the web's link address check from the closure rather than writing a second
      one.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): open the editor's panels as sheets or popovers`.

### Task B3: Assemble the chrome in DocumentEditor

**Files:**

- Create in `packages/native-ui/src/registry/`: `components/editor/editor-panels.tsx`, `lib/editor-anchor.ts`,
  `components/editor/document-editor.spec.tsx`, `lib/editor-anchor.spec.ts`
- Modify: `components/editor/document-editor.tsx`, `apps/native-preview-e2e/src/document-editor.spec.ts`

**Interfaces:**

- Consumes: A4's `EditorBridge` and `DocumentEditor`, B1's `KeyboardToolbar`, B2's panels and `EditorPanel`.
- Produces:
  - `anchorOf(rect: ContentRect, content: LayoutRectangle): ContentRect`: a request's WebView rect offset by the
    content's layout, in window coordinates.
  - `EditorPanels({ bridge, messages, open: EditorPanelName | null, onOpenChange(panel: EditorPanelName | null): void })`.
    It opens the panel `bridge.request` names, or the one the toolbar's `onOpen` names, in an `EditorPanel`
    anchored at `anchorOf(request.rect, ...)`, and calls `bridge.dismissRequest()` on close. Its `PANELS` table
    maps a panel name to its component; Tasks C1 to E1 each add their name to `EditorPanelName` and their row.
  - `DocumentEditor` mounts `EditorContent`, `KeyboardToolbar` and `EditorPanels`. `EmailEditor` and `SmsEditor`
    (Phase E) mount the same three.

- [ ] **Step 1: Write the failing specs:**
  - jest `editor-anchor.spec.ts`: `offsets a request's rect by the content's layout`.
  - jest `document-editor.spec.tsx`, with `editor-content` replaced at its module boundary by a fake that records
    `run` and pushes snapshots and requests:
    - `pressing Bold on the toolbar runs toggleBold in the content`;
    - `opens the panel the content requests and dismisses the request on close`: a `link` request shows the
      dialog named Link, and closing it clears `bridge.request`;
    - `opens the panel the toolbar's key names`: pressing Colour shows the colour dialog.
  - e2e `document-editor.spec.ts`: `Bold on the native toolbar bolds the selected word`: type `one`, select it
    with Shift+Home, press Bold, and the textbox holds a `strong` with text `one`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): assemble the document editor's chrome`.

### Task B4: Protocol and snapshot fields as typed stubs

**Files:**

- Modify: `packages/ui/registry/bases/base-ui/editor/native/protocol.ts`, `native/content-bridge.ts`

**Interfaces:**

- Produces, so that Tasks C1 to E1 each fill only their own producer function and command:
  - `ChromeRequest` gains `{ type: 'block-menu'; pos: number; rect: ContentRect }`,
    `{ type: 'block-toolbar'; pos: number; kind: 'image' | 'columns' | 'table' | 'section'; rect: ContentRect }`,
    `{ type: 'upload'; pos: number; slot: string; accept: string; rect: ContentRect }`,
    `{ type: 'address'; pos: number; slot: string; value: string; rect: ContentRect }`, and
    `{ type: 'variable'; query: string; rect: ContentRect }`.
  - `interface MenuItemSnapshot { id: string; label: string; group?: string; keywords: readonly string[]; active?: boolean; can: boolean }`.
  - `interface BlockLayoutAtCaret { pos: number; type: string; align?; width?: number | 'full'; columns?: { ratio: number[]; valign? }; table?: { columnWidths: number[] | null }; section?: { background?; padding?; width? } }`.
  - `interface PresetSnapshot { id: string; label: string; description: string; keywords: readonly string[]; can: boolean }`.
  - `ContentSnapshot` gains `slashItems: readonly MenuItemSnapshot[]` (C1), `blockMenu: readonly MenuItemSnapshot[]`
    (C2), `layout: BlockLayoutAtCaret | null` (C3), `presets: readonly PresetSnapshot[]` (D1),
    `body: string | null` and `variables: readonly string[]` (E2), `blocks: EditorEmailBlock[] | null` and
    `problems: readonly ProfileProblem[]` (E1).
  - In `content-bridge.ts`, one producer per field, each `(context: SnapshotContext) => <field type>` and
    returning the empty value until its task: `slashItemsOf`, `blockMenuOf`, `layoutOf`, `presetsOf`,
    `smsBodyOf`, `variablesOf`, `emailBlocksOf`, `problemsOf`.
    `SnapshotContext { editor: IEditor; slashQuery: string | null; presetQuery: string }`.
  - Bridge commands, each a stub returning false until its task: `insertSlashItem({ id })` (C1),
    `setPresetQuery({ query })` and `insertPreset({ id, level })` (D1).

- [ ] **Step 1: Add the types and stubs.** No behaviour changes, so no new spec.
- [ ] **Step 2: Run** `CI=true pnpm nx run @zeroxsolutions/ui:typecheck` and the `editor/native` specs.
      Expected: PASS.
- [ ] **Step 3: Commit** `feat(ui): declare the native protocol's requests and fields`.

## Phase C: blocks, menus and layout

### Task C1: The slash menu

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/slash-panel.tsx`, `slash-panel.spec.tsx`
- Modify: `content-bridge.ts` (`slashItemsOf` and `insertSlashItem` only), `editor-panels.tsx` (the `slash` row)
- Test: `.../editor/native/content-bridge.browser.spec.tsx`

**Interfaces:**

- Consumes: B4's `MenuItemSnapshot` and `slashItems`.
- Produces: `SlashPanel({ bridge, messages })`. `slashItemsOf` filters with the web `SlashMenu`'s own filter for
  the typed query, so native filters nothing.

- [ ] **Step 1: Write the failing specs:**
  - Browser: `lists the slash items the features offer, filtered as the web filters`. After typing `/tab`, the
    ids equal those the web `SlashMenu` shows for the same features and query, read from that component's items,
    not from a list written here.
  - Browser: `inserts a slash item by id and removes the typed query`.
  - jest: `lists the items the content sends, in its order`.
  - jest: `runs insertSlashItem with the pressed item's id`.
  - jest: `closes when the content sends slash-closed`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): offer the slash menu as a native panel`.

### Task C2: The block menu, Move up and Move down

**Files:**

- Modify: `packages/editor-core/src/document/core/` (a `moveBlock` command, with spec),
  `packages/ui/.../document/react/editor-block-menu.tsx` (Move up and Move down items, with words in the
  block-menu messages), `packages/ui/.../document/react/editor.tsx` (a tap on the grip sends `block-menu` in host
  mode), `content-bridge.ts` (`blockMenuOf` only, with `active` and `can` evaluated), `editor-panels.tsx` (the
  `block-menu` row), `chrome-host.browser.spec.tsx`, `apps/native-preview-e2e/src/document-editor.spec.ts`
- Create: `packages/native-ui/src/registry/components/editor/block-menu-panel.tsx` and its spec

**Interfaces:**

- Consumes: B4's `block-menu` request and `blockMenu` field.
- Produces: `moveBlock` with args `{ pos: number; direction: 'up' | 'down' }`. It is one undo step, and `can` is
  false at either end of its parent. `BlockMenuPanel({ bridge, messages })`.

- [ ] **Step 1: Write the failing specs:**
  - editor-core: `moves a top-level block above its previous sibling`, `refuses to move the first block up`,
    `moves a block inside a column within its column only`, `is one undo step`.
  - ui browser: `the web block menu moves a block down`.
  - ui browser, in `chrome-host.browser.spec.tsx`: `asks the host for the block menu on a tap of the grip`:
    `userEvent.click` on the grip sends `{type:'block-menu', pos, rect}`.
  - jest: `lists the block's actions and runs the pressed one with its args`.
  - jest: `disables Move up on the first block`.
  - e2e, chromium only: `a long-press on the grip moves the block`. Drive touch through a CDP session
    (`Input.dispatchTouchEvent`), hold until the content shows the move in progress (a locator wait), move below
    the next block and release; the textbox's paragraphs then read in the new order.
- [ ] **Step 2: Run** each. Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** in three parts: `feat(editor-core): move a block up or down`, then
      `feat(ui): move a block from the web block menu`, then
      `feat(native-ui): open the block menu as a native panel`.

### Task C3: Layout controls and touch in the content

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/layout-panel.tsx` and its spec
- Modify: `content-bridge.ts` (`layoutOf` only, read with the web's `layoutProps(attrs)`), the web `BlockToolbar`
  and `SectionToolbar`, which send `block-toolbar` in host mode, `packages/ui/registry/bases/base-ui/editor/styles.css`
  (hit areas of 44pt or more around width handles, column dividers and table borders), `editor-panels.tsx` (the
  `layout` row), `chrome-host.browser.spec.tsx`
- Test: `apps/native-preview-e2e/src/editor-layout.spec.ts`

**Interfaces:**

- Consumes: B4's `block-toolbar` request and `BlockLayoutAtCaret`.
- Produces: `LayoutPanel({ bridge, messages })` runs `setBlockLayout`, `setColumnsLayout`, `setTableLayout`,
  `insertSection` and `setSectionLayout` with the args editor-core's layout commands take.

- [ ] **Step 1: Write the failing specs:**
  - jest: `sets an image's alignment`, `sets full width`, `sets a two-column ratio`, `resets table widths`,
    `sets a section's padding`. Each asserts the recorded command and args.
  - jest: `offers only what the block takes`: an option is disabled where the snapshot's `can` is false.
  - Browser: `asks the host for the block toolbar when an image is selected`, with `kind: 'image'` and a `rect`.
  - e2e (375 wide): `dragging an image's width handle sets its width in one undo step`. Drag with `page.mouse`,
    press Save, and the saved document's image `attrs.width` changed; tap Undo on the native toolbar, press Save,
    and it returns.
  - e2e, chromium only: `a touch drag of the width handle sets the width`, through CDP touch input, asserted on
    the saved document the same way.
  - e2e: `a press 20pt off the visible width handle still resizes`: the drag starts 20px outside the drawn
    handle, and the saved width changed.
  - e2e: `selecting a table opens the layout panel as a sheet`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): set a block's layout from native controls`.

## Phase D: presets and uploads

### Task D1: Presets

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/presets-panel.tsx` and its spec
- Modify: `content-bridge.ts` (`presetsOf`, `setPresetQuery` and `insertPreset` only), `editor-panels.tsx` (the
  `presets` row), `document-editor.tsx` (the presets panel beside the content when `sideBySide`),
  `packages/native-ui/src/examples/document-editor-demo.tsx` (presets on), `apps/native-preview-e2e/src/document-editor.spec.ts`

**Interfaces:**

- Consumes: B4's `PresetSnapshot` and `presets`, B2's `useEditorLayout`.
- Produces: `PresetsPanel({ bridge, messages })`. Its search field runs `setPresetQuery` with `{ query }`, and
  `presetsOf` filters with the web presets panel's own search, so native filters nothing. Tapping a preset runs
  `insertPreset` with `{ id, level: 'top' }`. With `sideBySide` it is a side panel beside the content; otherwise
  it is an `EditorPanel`.

- [ ] **Step 1: Write the failing specs:**
  - Browser: `reports each preset with whether it fits at the caret`, read from the presets feature's own `can`.
  - Browser: `filters presets by the query with the web's own search`.
  - jest: `inserts the tapped preset at the caret's top-level position`.
  - jest: `sends the typed search to the content`: typing `hero` records `['setPresetQuery', { query: 'hero' }]`.
  - jest: `opens as a popover on a portrait tablet and beside the content on a landscape tablet` (768x1024, then
    1024x768).
  - e2e: `a preset tapped on a phone lands after the caret's top-level block`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): insert presets from a native panel`.

### Task D2: Uploads, pickers, paste and drop

**Files:**

- Create: `packages/native-ui/src/registry/lib/native-uploads.ts`,
  `components/editor/upload-panel.tsx`, and their specs; `packages/ui/.../editor/native/bridged-upload.ts` and
  its browser spec
- Modify: `packages/ui/.../document/uploads/upload-store.ts` (`start` takes `UploadSource`),
  `packages/ui/.../document/uploads/upload-tabs.tsx` (sends `upload` in host mode), `chrome-host.browser.spec.tsx`,
  `editor-content.tsx` (function props `onUploadBegin` and `onUploadCancel`; handle methods `uploadProgress` and
  `uploadSettled`), `editor-panels.tsx` (the `upload` row), `pnpm-workspace.yaml` (`expo-document-picker`,
  `expo-file-system` in `catalogs.expo`), the `package.json` of both preview apps (both, from the catalog),
  `packages/native-ui/src/examples/document-editor-demo.tsx` (a simulated upload that answers a `https:`
  address), `apps/native-preview-e2e/src/document-editor.spec.ts`

**Interfaces:**

- Consumes: B4's `upload` request.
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
      the host handed a `file://` uri.
  - jest `upload-panel.spec.tsx` (pickers mocked at their boundary):
    - `takes a photo from the library and hands it to the host as a native file`, with
      `{ uri, name, mimeType, size }` taken from the asset;
    - `a cancelled picker changes nothing`;
    - `shows the host's uploading words for a native file`.
  - Browser `bridged-upload.browser.spec.tsx`:
    - `lands the url the native side settles, in one undo step`;
    - `refuses a settled blob: address`;
    - `retry begins the same source again`;
    - `refuses a pasted file over maxBytes before it crosses`, where `port.begin` is never called. In chromium,
      with clipboard permissions granted in the provider's context, write the image with
      `navigator.clipboard.write`, then press the paste shortcut in the content.
  - Browser, in `chrome-host.browser.spec.tsx`: `asks the host for an upload with the slot's accept`.
  - e2e on the export: `an image chosen through the library picker uploads and lands`. Playwright's `filechooser`
    answers expo-image-picker's web input, and the demo's simulated upload answers a `https:` address.
- [ ] **Step 2: Run** each. Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Device check:** the camera, library and files pickers in Expo Go on both platforms. The local
      preview of a `file://` uri shows in the content.
- [ ] **Step 6: Commit** `feat(native-ui): upload from the device's pickers and pastes`.

## Phase E: the SMS and email editors, the preview and the Viewer

### Task E2: The SMS editor

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/sms-editor.tsx`, `sms-meter.tsx`, and their specs;
  `src/examples/sms-editor-demo.tsx`; `apps/native-preview-e2e/src/sms-editor.spec.ts`
- Create: `packages/native-ui/src/registry/components/editor/variable-panel.tsx` and its spec, which E1 uses as
  well
- Modify: `content-bridge.ts` (`smsBodyOf` and `variablesOf` only), `profiles/variables/variable-menu.tsx`
  (sends `variable` in host mode), `chrome-host.browser.spec.tsx`, `editor-panels.tsx` (the `variable` row),
  `packages/native-ui/src/examples/index.ts`

**Interfaces:**

- Consumes: B3's assembly, B4's `variable` request, `body` and `variables`.
- Produces: `SmsEditor(props)`, with the web's `SmsEditorProps`; `onChange(body: string)` fires from the
  snapshot's `body`, and `useEditorBridge({ value })` gives `echoOf`. `SmsMeter({ body, profile, messages })`
  reads `measureSmsBody(body)` from `@zeroxsolutions/editor-core/profiles/index`.
  `VariablePanel({ bridge, messages, variables })` runs `insertVariable` with `{ key }`.

- [ ] **Step 1: Write the failing specs:**
  - jest: `counts units and segments`: 160 GSM-7 characters read 1 segment, 161 read 2, and 70 UCS-2 characters
    read 1, through the default `smsMeter` words.
  - jest: `announces going over maxSegments`.
  - jest: `inserts the variable picked from the panel the content asked for`, which records `insertVariable`
    with the picked key from the profile's variables.
  - Browser, in `chrome-host.browser.spec.tsx`: `asks the host for the variable menu with the typed query`.
  - e2e: `typing past one segment updates the native counter`.
  - e2e: `typing fast while the host echoes value keeps every character`: the demo holds `value` in state and
    echoes each `onChange`; `pressSequentially` of 200 characters with no delay, then the textbox's text equals
    them.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): edit an SMS with a native counter`.

### Task E1: The email editor and its preview

**Files:**

- Create in `packages/native-ui/src/registry/components/editor/`: `email-editor.tsx`, `email-preview-frame.tsx`
  (`'use dom'`), and the editor's spec
- Create: `packages/native-ui/src/examples/email-editor-demo.tsx`, `apps/native-preview-e2e/src/email-editor.spec.ts`,
  `packages/ui/registry/bases/base-ui/editor/native/round-trip.browser.spec.tsx`
- Modify: `content-bridge.ts` (`emailBlocksOf` and `problemsOf` only), the web address fields that send `address`
  in host mode (`document/blocks/block-address-popover.tsx`, `profiles/email/email-address-popover.tsx`),
  `chrome-host.browser.spec.tsx`, `editor-panels.tsx` (the `address` row), `packages/native-ui/src/examples/index.ts`

**Interfaces:**

- Consumes: B3's assembly, B4's `address` request, `blocks` and `problems`, C1's and C2's requests, D2's
  `NativeUpload` and `UploadPanel`, E2's `VariablePanel`.
- Produces:
  - `EmailEditor(props: NativeEmailEditorProps)`. The props are the web's `EmailEditorProps`, minus
    `features`/`blocks` (host file) and `renderBlockAdornment`, with `upload: NativeUpload`. `onChange(value)`
    fires from the snapshot's `blocks`.
  - `EmailPreviewFrame({ html: string; title: string })`: an `<iframe sandbox="allow-scripts" srcDoc>`, as the web
    preview draws.
  - The preview is beside the content when `sideBySide`, and behind a `Tabs` Edit/Preview otherwise.

- [ ] **Step 1: Write the failing specs:**
  - jest: `reports each edit as email blocks`.
  - jest: `reports the profile's problems to onValidate`.
  - jest: `a profile crosses the bridge and validates as the original does`. Build
    `emailProfile({ variables })`, round-trip it through `JSON.parse(JSON.stringify(...))`, and `validate` a
    fixed document with both; the problems are equal.
  - jest: `read only shows no toolbar and no panel opens`.
  - Browser: `locked structure refuses the slash menu and the block menu`. No `slash` or `block-menu` request is
    sent, and every item in the snapshot's `blockMenu` has `can` false.
  - Browser, in `chrome-host.browser.spec.tsx`: `asks the host for an address field's value`.
  - Browser `round-trip.browser.spec.tsx`, for a document, an email and an SMS: `a document written in host mode
    opens unchanged in the web editor`: host-mode content, then the snapshot's `doc`, then
    `JSON.parse(JSON.stringify(...))`, then a web-chrome editor, and `getJSON()` is equal; and `a document written
    on the web opens unchanged in host mode`, the reverse.
  - jest: `offers the email profile's variables when the content asks`.
  - jest: `shows the preview behind a tab on a phone and on a portrait tablet, and beside the editor on a
    landscape tablet` (375x812, 768x1024, 1024x768), asserting the role of tab or the absence of tabs.
  - e2e:
    - `the email content is a textbox named by the host's label`: `getByRole('textbox', { name })`.
    - `the preview frame shows the rendered email`: the frame's text holds the demo's heading.
    - `a French host sees French in the toolbar, the sheets and an upload`.
    - `editing an address field opens a native sheet`.
    - one unhappy-path spec, `refused inputs answer with the email's own messages`: an `http:` image address, a
      too-large file, and a missing required block.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): edit and preview an email natively`.

### Task E3: The Viewer

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/document-viewer.tsx`
- Modify: `packages/native-ui/src/examples/document-editor-demo.tsx` (a `document-viewer` section that shows the
  saved document), `apps/native-preview-e2e/src/document-editor.spec.ts`

**Interfaces:**

- Consumes: A4's `EditorContent` and `getJSON`.
- Produces: `DocumentViewer({ doc: DocJSON; features?: readonly string[] })`. It is `EditorContent` with
  `kind: 'viewer'`, `CONTENT_STYLE` and the app's colour scheme, and `dom={{ matchContents: true }}`, so its height
  follows the document.

- [ ] **Step 1: Write the failing e2e** `the viewer shows the document the editor saved, read only`: type, press
      Save, and the viewer section holds the text and no textbox.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): show a document read only`.

## Phase F: the registry items

### Task F2: The registry items in both engines

**Files:**

- Modify: `packages/native-ui/registry.json`, `src/build/web-twins.spec.ts`, `tools/build-registry.mts` (each
  editor item's `files` gain the closure under `~/components/editor/web/`, `content.css` and `content-style.ts`,
  and its `dependencies` gain the closure's packages, versioned from `packages/ui/package.json`)

**Interfaces:**

- Consumes: A4's `content-features.ts`, which this task registers in `editor-content` as a file the host owns.
- Produces these items:
  - `editor-content`: the DOM file, the closure, `content.css`, `content-features.ts`, and the bridge lib.
  - `editor-chrome`: toolbar, panels, `editor-panels.tsx` and uploads.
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

G1, then G2, then G3, then G4.

### Task G1: Docs pages and demos

**Files:**

- Create: `packages/native-ui-docs-web/content/native/components/{document-editor,email-editor,sms-editor}.mdx`
- Modify: `content/native/components/meta.json`; the web demos in `packages/ui/registry/bases/base-ui/examples/`
  that hold the three editors' documents (each exports its document); the native demos
  `document-editor-demo.tsx`, `email-editor-demo.tsx` and `sms-editor-demo.tsx` (each imports that export)

**Interfaces:**

- Consumes: the `<NativePreview name="<item>-demo" />` and `<InstallCommand name="<item>" />` sections, as sibling
  pages write them (Usage, API reference, Differences from upstream).

- [ ] **Step 1: Swap the native demos' content** for the web demos' exports. The demos' own e2e specs are the
      check that they still open: run `document-editor`, `editor-layout`, `email-editor` and `sms-editor`.
- [ ] **Step 2: Write** the pages. Each documents `upload`'s native file, `features` by name,
      `content-features.ts`, the phone, portrait-tablet and landscape-tablet layouts, and for email and SMS that
      restoring an older emitted `value` takes a copy (`structuredClone`), because the same object is an echo.
- [ ] **Step 3: Run** `native-source.spec.ts` and the four e2e specs. Expected: PASS.
- [ ] **Step 4: Commit** `docs(native-ui): document the native editors`.

### Task G2: e2e over both preview exports

**Files:**

- Modify: `apps/native-preview-uniwind/package.json` (a `serve-static` target on port 8791),
  `apps/native-preview-e2e/playwright.config.mts` (one project per engine and browser, each with
  `metadata: { engine }` and its base URL, `/native-preview/` or `/native-preview-uniwind/`),
  `apps/native-preview-e2e/package.json` (`e2e` depends on both `export` targets), `src/test/preview.ts`
  (`openDemo` reads the engine from `test.info().project.metadata`)

**Interfaces:**

- Produces: `openDemo(page: Page, demo: string): Promise<void>`, unchanged, so no spec file changes. It opens the
  engine's export for the running project.

- [ ] **Step 1: Run** the editor specs (`document-editor`, `editor-layout`, `email-editor`, `sms-editor`) against
      the Uniwind export. Expected: FAIL, because no server serves it.
- [ ] **Step 2: Wire the server and the projects.** **Step 3: Run** them with the cache skipped. Expected: PASS
      on both engines in chromium, firefox and webkit, with the CDP touch cases on chromium only.
- [ ] **Step 4: Commit** `test(native-preview): run the editor e2e on both engines`.

### Task G3: The native visual suite

**Files:**

- Create: `apps/native-preview-e2e/playwright.visual.config.mts`, `src/visual/editors.visual.ts`, and
  `apps/native-preview-e2e/visual-baselines/`
- Modify: `apps/native-preview-e2e/package.json` (a `test-visual` target), `.gitattributes`
  (`apps/native-preview-e2e/visual-baselines/**/*.png filter=lfs diff=lfs merge=lfs -text`)

**Interfaces:**

- Consumes: G1's demos and G2's servers for both engines.
- Produces: screens for each editor demo, the keyboard toolbar, each panel open, an upload in flight, and the
  email preview. Each is captured in both engines (`nativewind`, `uniwind`) x 8 styles x light and dark x 375 and
  1024 wide, with Playwright `toHaveScreenshot` at the tolerance `packages/ui`'s suite counts (every differing
  pixel). External hosts are answered with the same stand-in image and font that `vitest.visual.config.mts` uses.

- [ ] **Step 1: Run** `CI=true pnpm nx run @zeroxsolutions/native-preview-e2e:test-visual`. Expected: FAIL, with no
      references.
- [ ] **Step 2: Write the references** on Linux in the container that `packages/ui`'s `test-visual-linux` uses,
      look at every one, and commit them through LFS.
- [ ] **Step 3: Run** again. Expected: PASS. Then change one slot in `style-lyra.css` locally and check that the
      lyra captures go red, and switch the theme in a capture and check that the dark captures go red, before
      reverting both.
- [ ] **Step 4: Commit** `test(native-preview): capture the native editors' look`.

### Task G4: The docs site shows the demos

**Files:**

- Modify: `apps/registry-native-ui-docs-zone-e2e/src/native-component-demos.spec.ts`

- [ ] **Step 1: Write the case** `each editor page's demo holds an editable content named by its label`, for each
      of the three pages at `/native/components/nativewind/<item>`, reached with `inside(page, '<Item> demo')`.
- [ ] **Step 2: Run** it against the pages built by `wrangler:build`. Expected: PASS, because G1's pages exist.
      Then rename one demo's label locally, run, see that page's case FAIL, and revert.
- [ ] **Step 3: Commit** `test(native-docs): reach the editors' demos on their pages`.

## Open risks

- **CSS in a DOM component under NativeWind's Metro.** `withNativeWind` processes CSS, and Task F1's export check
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
