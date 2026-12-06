# Native editors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Document Editor and its Viewer, the email editor with its preview and the SMS editor as React Native
registry items in `nativewind-*` and `uniwind-*`, eight styles each: the web editor's engine edits the content inside
an Expo DOM component, and every piece of chrome around it is native.

**Architecture:** The web editors gain a `chrome: 'host'` mode in which their chrome parts draw nothing and the
panels they would open go to the host as requests. A web-side content bridge turns the editor's state into one
snapshot per frame and runs commands by name. A `'use dom'` component in native-ui wraps the two, and native chrome
(the toolbar above the keyboard, panels, popovers on a tablet) reads the snapshot and sends commands back. The
native chrome is built as the web's families, 1:1: the same roots and parts (`DocumentEditor`,
`DocumentEditorToolbar`, `EmailEditor`, `EmailEditorToolbar`, ...), so a host places a part, such as the toolbar in
a screen header, as it does on the web. The native build copies the web editor's sources, with their `cn-*` slots,
into the native items, together with the content CSS that Tailwind 4 compiles from the eight sheets.

**Tech Stack:** Expo SDK 56 (`expo@56.0.24`, React Native 0.85.3, native React 19.2.3; the web stays on 19.3.1),
Expo DOM components on `@expo/dom-webview ~56.0.6`, Tiptap 3 through `@zeroxsolutions/editor-core`, native-ui parts
(`Drawer`, `Popover`, `ToggleGroup`, `Toggle`, `Tabs`, `Button`), react-native-reanimated 4.3.1 (worklets 0.8.3)
`useAnimatedKeyboard`, `expo-image-picker ~56.0.25`, `expo-document-picker ~56.0.4`, `expo-file-system ~56.0.11`,
Tailwind 4 through `@tailwindcss/postcss`, jest-expo with `@testing-library/react-native`, vitest browser
(Chromium) in `packages/ui`, Playwright over the native-preview web export. The items pin the SDK 56 versions of
`expo/bundledNativeModules.json`, and the apps follow the versions `@nx/expo` names.

**Spec:** `docs/superpowers/specs/2026-11-28-native-editors-design.md`

**Order:** A1 has landed. Then X1, X2, X3, X4 (the Expo change), then A2, A3, A4, F1, B1, B2, B3, B4, C1, C2,
C3, D1, D2, E2, E1, E3, F2, G1, G2, G3, G4, then H1 (long-press drag). One implementer at a time unless the
dependency graph below names a pair. Each task starts from the commit the one before it landed.

**Dependency graph.** Read 2026-12-01; it decides which pairs may run in parallel worktrees, at most two
implementers, each with a node_modules of its own, with the controller holding the one heavy run at a time.

```
X1 -> X2 -> X3 -> X4
X4 -> A2 ----------------------------+
X4 -> A3 ----------------------------+-> A4 -> F1 -> B1 -+-> B3 -> B4 -> C1 ---------+
                                                     B2 -+            |   C2 (grip) -+-> E1 -> E3 -> F2 -> G1 -> G2 -> G3
                                                                      |   C3 --------+                      |          G4 (after G1)
                                                                      |   D1         |
                                                                      |   D2 --------+
                                                                      +-> E2 --------+
E1 -> H1
```

| Pair    | Files shared                                           | Merge point and conflict                                                                                                |
| ------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| A2 / A3 | none if A3 leaves `packages/ui` alone                  | both land before A4; rerun `build-registry` after the merge, as A3's entry glob `native/*.ts` sees A2's files only then |
| B1 / B2 | `profiles/messages.ts`, none once B1's keys land in A2 | before B3; `EditorPanelName` is fixed in A4                                                                             |
| C1 / C3 | none in code after B4's split                          | after both, `build-registry` and the native specs once more                                                             |
| D1 / E2 | the `examples/index.ts` line                           | D1 first                                                                                                                |
| C2 / E2 | `email-kit.ts`, `email-editor.tsx`, `messages.ts`      | C2 first                                                                                                                |

Not in parallel: X1 and X2, A4, B3, B4, C2 with D2 or C3, D2 with anything touching uploads or E1, E1, F2, G3.
Wall time is the heavy runs (browser runs, `build-registry`, two exports, the e2e, the gate), which queue one at a
time on 16 GB even for a pair: only A2/A3 clearly saves time.

## Where the recon disagreed with the spec

The spec now carries points 1, 2 and 6 (its Calls 3, 1 and 5); they stay here as the reasons behind the tasks that
implement them. The owner should confirm or overrule the others before Phase A starts. The tasks below follow the
corrections.

1. **Call 3 (the WebView) had the default backwards; the spec now names `@expo/dom-webview`.** In `expo@56.0.24`,
   `src/dom/webview-wrapper.tsx` reads `dom?.useExpoDOMWebView ?? true`, so the default WebView is
   `@expo/dom-webview` (`~56.0.6`, a runtime dependency of `expo` itself), not `react-native-webview` (an optional
   peer, 13.16.1 in SDK 56, installed nowhere). The plan keeps the default: no file sets `useExpoDOMWebView: false`
   and none adds `react-native-webview`. The email preview is a second DOM component. Expo Go from the stores opens
   SDK 58 only, so no store app opens these demos: the docs' QR is hidden (owner, 2026-12-01) and what a device shows
   is listed in the spec as not verified by the suites.
2. **Call 1 (web items as registry dependencies by URL) broke a native host; the spec now copies the closure.** The
   closure of `document-editor`, `email-editor` and `sms-editor` holds `@shadcn/*` items (`button`, `popover`,
   `tooltip`, `utils` and more) and `@zui/lucide-*-icon` items, at least 248 source files in all (an import walk that
   read single-quoted imports only; the vendored `ui/*` use double quotes, so `webClosure` parses rather than
   matches). shadcn writes those to `components/ui/button.tsx`, `lib/utils.ts` and `components/general/...`, the same
   paths where the native items live. Answering yes overwrites the native files; answering no leaves the web sources
   importing native ones. The web items also name each other as `@zui/<name>`, and in a native host `@zui` is the
   native registry, so `@zui/document-editor` would resolve to the native item itself. Correction: the native build
   copies the web closure, as written, with its `cn-*` slots, into the native items under `components/editor/web/`,
   with imports rewritten to that folder, and Task F1 compiles the eight sheets over that source (owner, 2026-12-01).
   A copy resolved per style would drop every rule a slot carries under a state or `:has()`. The items declare the
   closure's npm packages as dependencies. It is still one install and still no new published package (Tasks A3 and
   F2).
3. **A host cannot pass the web's `features`, or a function inside `messages`, across the bridge.** DOM component
   props are JSON. Only top-level function props are marshalled, as async calls (`expo/src/dom/marshal.tsx`). An
   `EditorFeature` (extensions, node views) and message entries such as `uploading(fileName)` or
   `tooLarge(maxBytes)` are functions, so the anti-goal "the same ... `features` props" cannot hold as written.
   Correction: `features` crosses as the names of the standard kit's features. A host's own features, email
   blocks and presets go in `components/editor/content-features.ts`, a file the item writes once and the host then owns, which the
   DOM content imports (Task A4 creates it, Task F2 registers it in the item). Function messages are evaluated on
   the native side, which holds every argument they take (file names, the host's limits), and they cross as
   strings.
4. **Move up / Move down do not exist on the web.** The web block menu has no move items and editor-core has no
   move command; blocks move by drag only. The spec's non-goal sends a missing feature to the web first, so Task C2
   adds `moveBlock` to editor-core and to the web block menu before native uses it.
5. **No native visual suite exists.** The only `test-visual` target is `packages/ui`'s vitest suite. No native
   project has screenshots, and `native-preview-e2e` covers the NativeWind export only. Task G3 adds the suite,
   and Task G2 adds the Uniwind export to the e2e run (Call 6).
6. **Call 5's first echo rule reset the caret under fast typing; the spec now has the rule below.** The first
   version applied a `value` "only when it differs from the last document emitted". A host that echoes `value`
   through state renders r1's document after the content has already emitted r2, so that rule replaced the
   document with an older one and moved the caret. Correction:
   an echo is a value the content sent and the host has not yet acknowledged. The native side keeps the values
   handed to `onChange` with their revisions: email by object identity, SMS by string equality (an SMS `value` is
   a string, which has no identity). A value that matches revision n is an echo and forgets every revision below
   n. A value that matches nothing kept replaces the document. So an older document the host restores once it has
   acknowledged a newer one is applied, with no copy. The list is cut to the last 256, so a host that never echoes
   holds no more.
7. **Expo DOM components start from frozen props.** In 56.0.24, `dom-entry.tsx` starts from `initialProps`,
   frozen at mount in `webview-wrapper.tsx`; a prop update sent before its listener is lost, and the wrapper
   reloads the WebView on the first props when the system kills its process. A ready handshake (Task A4) answers
   both.

## Global Constraints

- Expo SDK 56: `expo@56.0.24`, `react-native@0.85.3`, native React 19.2.3, Reanimated 4.3.1, worklets 0.8.3. The
  items pin the versions of `expo/bundledNativeModules.json` (shadcn-ui/ui#11275, open on 2026-12-01, is why an
  item cannot leave its versions to the host); the apps follow the versions `@nx/expo` names and never go past its
  range without the owner. DOM components use the default `@expo/dom-webview`, and no file sets
  `useExpoDOMWebView`.
- What a host passes matches the web. The Document Editor takes the web `DocumentEditorProps`
  (`document/react/document-editor.tsx`), which also takes `children` and div props: `content` (the initial
  document only, as on the web), `editable`, `onChange(delta: Delta)` with each step-sized delta as on the web,
  `features` (by name), `onReady`, `blockMenuLabel` and `gripLabel`. It has no `messages` and no `value`, as on
  the web. `EmailEditor` and `SmsEditor` take the web's props (`profile`, `value`, `label`, `messages`,
  `readOnly`, `presets`, `required`, `structure`, `uploadLimits`, `onChange(value)`, `onBlur`, `onValidate`, and
  for email `renderer`, `previewInput` and `sender`). `upload` is
  `(file: { uri: string; name: string; mimeType: string; size: number }, options: { signal: AbortSignal; onProgress(fraction: number): void }) => Promise<{ url: string }>`.
- A document, an email and an SMS saved on native open on the web with the same `getJSON()`, and the reverse holds
  too. No block, mark or layout value exists on one side only.
- The chrome uses only native-ui parts and their slots, in all eight styles (`vega nova maia lyra mira luma sera
  rhea`). With `chrome: 'host'`, the web's family chrome parts draw nothing. What A1 left drawn in host mode
  (`BlockToolbar`, the section, columns and code-settings toolbars, the block address popovers, the button, math
  and image popovers, every `EditorTooltip`, the problem markers, `EmailEditorFooter`, `SmsEditorMeter`) is moved
  behind `ChromeHostProvider` by the task that brings its native twin.
- The native chrome is the web's families 1:1: same file name, root and parts, plain `function` declarations,
  one `export { }` at the foot, state shared through the root's context (`lib/family-context.ts`, the web's,
  React Native free), and `useX must be inside X` as the web words it. Native parts carry no `data-slot`. A root
  given no children draws the web's arrangement: the toolbar part (`DocumentEditorToolbar`, `EmailEditorToolbar`,
  `SmsEditorToolbar`, each drawing the shared `EditorToolbar`) above the keyboard in `EditorKeyboardDock`; a host
  may place the toolbar part in a screen header instead. No recipe carries placement.
- Names, from the web at HEAD:

| Plan name before                                                                        | Now                                                                                                                                                                            |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Editor`, `editor.tsx`, `Viewer`, `viewer.tsx`, `EditorProps`                           | `DocumentEditor`, `document-editor.tsx`, `DocumentViewer`, `document-viewer.tsx`, `DocumentEditorProps`                                                                        |
| `editor-block-menu.tsx`                                                                 | `DocumentEditorBlockMenu` in `document-editor.tsx`; items in `document/features/standard/standard-ui.tsx` and `profiles/email/email-kit.ts`                                    |
| `KeyboardToolbar`                                                                       | `DocumentEditorToolbar`, `EmailEditorToolbar`, `SmsEditorToolbar` over `EditorToolbar` (`document/ui/editor-toolbar.tsx`; `...Item`, `...Group`, `...Separator`, `...Trigger`) |
| the toolbar's keyboard placement                                                        | `EditorKeyboardDock` (`editor-keyboard-dock.tsx`), which the root puts round the toolbar when childless                                                                        |
| `EditorContent` (the DOM file)                                                          | kept; `DocumentEditorContent`, `EmailEditorContent`, `SmsEditorContent` mount it                                                                                               |
| `SlashPanel`, `BlockMenuPanel`                                                          | `DocumentEditorSlashMenu`, `DocumentEditorBlockMenu` over the shared `EditorMenu` (`document/ui/editor-menu.tsx`; `...List`, `...Item`, `...Empty`)                            |
| `PresetsPanel`                                                                          | `EditorPresetsPanel` (`editor-presets-panel.tsx`; `...Header`, `...Search`, `...List`, `...Item`)                                                                              |
| `SmsMeter` (`sms-meter.tsx`)                                                            | `SmsEditorMeter`, in `sms-editor.tsx`                                                                                                                                          |
| `EmailPreviewFrame`                                                                     | `EmailPreview` (`email-preview.tsx`, parts as the web's: `...Frame`, `...Header`, `...Sender`, `...Subject`, `...Preheader`); the DOM file is `email-preview-frame.tsx`        |
| `VariablePanel`                                                                         | `VariableMenu` (`variable-menu.tsx`)                                                                                                                                           |
| `BlockTypePanel`, `AlignPanel`, `ColorPanel`, `LinkPanel`, `LayoutPanel`, `UploadPanel` | each in the file named for its root (`block-type-panel.tsx`), no slot of another root                                                                                          |
| `ResizeHandle`; `TabBar` `surface`/`shape`/`side`; `UnsavedChangesToolbar` `side`       | `WidthHandle`; those props are gone                                                                                                                                            |

- `'use dom'` and the family rule: SDK 56's Babel plugin (`use-dom-directive-plugin.js`) throws on any
  `export { }` and `export type { }`, and admits inline `export interface` / `export type` and one default export.
  A DOM file writes `function EditorContent(...) {}` and `export default EditorContent;` at the foot; types other
  files need live in `lib/editor-bridge.ts`.
- Native guards a task meets: `roles.spec` (every `registry:component` has a role from `src/build/roles.ts`),
  `web-twins.spec` (categories equal to the twin's, slot parity of the first file), `style-overrides.spec` and
  `looks-outside-slots.json` (no new look outside a slot), and `packages/ui`'s `zui-slots.spec.ts` (a slot in the
  eight sheets that no web item or the site writes fails, so a native-only slot cannot be added there). Use the
  existing slots (`cn-editor-toolbar`, `cn-floating-toolbar`, `ui/*` parts); if one is truly missing, its task
  first extends `zui-slots.spec.ts` to count native sources, red then green.
- The host's style and theme cross the bridge as `EditorContent`'s `style` and `theme` props and switch without a
  reload. The content CSS of each style applies only under that style's content root, because the web export
  loads all eight styles' sheets into one page.
- No popover, toolbar or caret sits behind the keyboard. Touch targets in the content are at least 44pt, authored
  in the web editor's `styles.css`.
- Phone layout below a 640px window width, tablet layout at 640px and wider (the web's 40rem). This does not use
  `useIsMobile` (768). Panels are sheets on a phone and popovers anchored to the block on a tablet, except the
  slash and variable menus, which on a phone are a non-modal panel above the keyboard dock, so the caret stays in
  the content while the author types the query (owner, 2026-12-01). What the web
  shows beside the editor (the presets panel, the email preview) is beside it only on a tablet in landscape
  (`width > height`); a portrait tablet shows it as a phone does.
- The content sends at most one snapshot per animation frame, and `onChange` fires at most once per frame. A
  `value` is applied only when it is not an echo, by the rule of the recon's point 6.
- No `blob:` or `data:` address reaches the document, `onChange` or the email render.
- Chrome strings come from `messages` under the web's `ProfileEditorMessages` keys, which are top level
  (`messages.bold`, `messages.link`), with English defaults. The Document Editor's chrome shows the English
  defaults, because the web Document Editor takes no `messages`. English defaults are never imported from a
  module that reaches React DOM or Tiptap: `profiles/messages.ts` imports `document/features/image/image.tsx`, so
  A2 moves what native needs into plain `.ts` files first.
- Every item works in both engines (`nativewind`, `uniwind`) and both preview apps (`native-preview`,
  `native-preview-uniwind`).
- Tests use real input: `userEvent.setup().press/type` in jest-expo, Playwright input in a browser. No spec asserts
  a class name or a measured style, because appearance belongs to Task G3's screenshots. Content behaviour, and
  anything drawn inside a `'use dom'` component, is asserted in a real browser (vitest browser in `packages/ui`,
  Playwright over the export), because jest replaces a DOM component with a WebView proxy. Every test is run red
  before its code is written. A native module with no JS test instance (`expo-image-picker`,
  `expo-document-picker`, `expo-file-system`) is replaced with `jest.mock` at its module boundary, as
  `avatar-picker.spec.tsx` does.
- Every command runs through the controller's `run.sh` (pnpm 10.33.0; another pnpm is refused), one heavy run at
  a time. Red and green: `CI=true pnpm nx run @zeroxsolutions/native-ui:test -- <path> -t '<name>'`,
  `CI=true pnpm nx run @zeroxsolutions/ui:test -- --run <path>`,
  `CI=true pnpm nx run @zeroxsolutions/editor-core:test -- --run <path>`,
  `CI=true pnpm nx run @zeroxsolutions/native-preview-e2e:e2e -- <spec>`. `native-ui:test` runs NativeWind's files
  only (`jest.config.cts`), so a Uniwind difference is seen by G2's e2e only. Jest resolves `@/` to
  `dist/src/nativewind-vega`, so run `pnpm nx run @zeroxsolutions/native-ui:build-registry` after a change under
  `packages/ui` and before a native spec that imports it. A task ends with, uncached: `run-many -t lint typecheck
  test`; the builds of registry-ui, registry-editor-docs-zone and registry-native-ui-docs-zone
  (registry-editor-docs-zone has no typecheck target and `run-many` skips a missing target silently, so only its
  build checks its types); both preview exports; `native-preview-e2e:e2e`, whole, once the task touched native;
  `nx format:check --all`. Appearance, at G3 and in any task that edits `styles.css`, a sheet or a drawn web part
  (A2 if it draws, C2, C3): no Docker runs on the owner's Mac, so a change is judged there by
  `pnpm nx test-visual @zeroxsolutions/ui` before and after (its `-darwin` references are git-ignored), and the
  committed `-linux` references come from CI's `visual` job at the pull request through
  `pnpm nx adopt-visual @zeroxsolutions/ui`. Nothing is pushed until the owner says so.
- Dependencies: `expo-document-picker ~56.0.4` and `expo-file-system ~56.0.11` join `catalogs.expo` in
  `pnpm-workspace.yaml` in Task D2, which first uses them. The closure's packages are declared by `native-ui` in
  Task A3 (its emitted tree is type checked from `packages/native-ui`), and by both preview apps in Task A4; each
  second declarer moves the package to the catalog.
- Commits: Conventional Commits, header of 72 characters or fewer, plain ASCII, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Stage by path only. Never stage
  `apps/native-preview-uniwind/uniwind-types.d.ts` or `apps/registry-editor-docs-zone/next-env.d.ts`. Never use a
  bare `git stash`.
- Waits in tests are conditions (`waitFor`, `expect.poll`, a locator), never timers. An assertion that waits on a
  WebView or a DOM component starting cold carries its own deadline (`DRAWN` in `apps/native-preview-e2e`).

## Review Focus

1. **A host echoing `value` through state while the author types fast.** The caret stays put and no keystroke is
   lost, because an echo is never applied. Test: Task A4 `passes the revision of the snapshot whose document the
   host echoes` and `applies an older document restored after a newer one was acknowledged`. e2e: Task E2 `typing fast while the host echoes value keeps every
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
6. **A WebView the system killed.** The content reloads with its first props; the native side sends the last
   document again and nothing acknowledged is lost. Test: Task A4 `sends the last document again after the content
   reloads`.

---

## Phase X: the Expo change

Before A2. The workspace is on SDK 58; the trial of 0002a853 does not apply as a diff, because native-ui has
changed since (`resize-handle` became `width-handle`, the `ai-provider-*`, `model-*` and `password-strength`
items were renamed, `ui/resizable.tsx` was rewritten), so each task redoes it by rule. Source changes come first,
on 58, because the fixed sources compile on both, so every commit is green and the version bump is small. On
2026-12-01 there were 237 `ComponentProps<typeof View|Text|TextInput|ScrollView|Image>` in 77 files.

**First step, before X1: the controller re-cuts the copies.** The native run's `global-constraints.md` and every
`task-*-brief.md` under `.superpowers/sdd/2026-11-28-native-editors/` were cut from the plan before this revision,
so a subagent given one would build to the old names, SDK 58 and the old echo rule. The controller cuts them again
from this plan before dispatching X1, and dispatches no task from a copy older than the plan.

**Undo.** One commit per step, no history rewrite. X1 stands alone on 58. X2 is undone by `git revert` of its
commits (lockfile included) and `pnpm install --frozen-lockfile` with 10.33.0, then `pnpm-lock.yaml` is checked to
be the pre-X2 blob. X3 and X4 revert alone; X3's pins go if X2 goes. Nothing reaches users before a deploy: no
`eas update`, no `wrangler deploy` from the branch.

### Task X1: The items compile on React Native 0.85 and 0.88

**Files:**

- Create: `packages/native-ui/src/registry/lib/key-events.ts`, `packages/native-ui/tsconfig.floor.json`
- Modify: the keyboard items (`ui/{calendar,carousel,resizable,slider,sonner}.tsx`, `lib/charts.tsx`,
  `file-tree.tsx`, `width-handle.tsx`), `input-group`, `number-field`, `tree-item`, `message-scroller`,
  `context-menu`, `dropdown-menu`, `menubar`, `direction`, `button`, every `ComponentProps` site, the demos and
  specs that name instance types, `packages/native-ui/registry.json` (the `key-events` item and its users),
  `packages/native-ui/package.json`; docs `file-tree.mdx`, `width-handle.mdx`, `number-field.mdx`

**Interfaces:**

- Produces: `KeyDownEvent`, `KeyDownProps` (types only, spread onto the View). `native-ui:typecheck-floor`
  compiles `dist/src/<engine>-<style>` of all 16 trees against the floor (`react-native` 0.85.3, Reanimated 4.3.1
  and worklets 0.8.3 as npm aliases while the workspace is on 58); `typecheck` depends on it.

- [ ] **Step 1 (red):** add the floor target and run it: 49 errors per tree in the trial. Read one error of each
      of the trial's causes 1-7.
- [ ] **Step 2:** `lib/key-events` and the keyboard items. A spec per item presses a key and sees the effect (they
      exist: `resizable`, `slider`, `calendar`, `carousel`, `sonner`, charts, `file-tree`, `width-handle`), since
      the spread is not excess-checked.
- [ ] **Step 3:** `ComponentPropsWithRef`; `ComponentRef<typeof TextInput>`; a null `onPress`; `direction` without
      the cast; `slider.rangeSize`.
- [ ] **Step 4:** `button`: a null `disabled` adds nothing to `accessibilityState`. Spec, red first: `a null
      disabled leaves the caller's accessibilityState`.
- [ ] **Step 5:** docs `file-tree.mdx`, `width-handle.mdx`, `number-field.mdx` promise a hardware keyboard on
      Android, but React Native keeps `enableKeyEvents` false by default on both versions: write "the web, and
      Android where the app turns key events on".
- [ ] **Gate:** `typecheck-floor` 0 errors in 16 trees; native-ui test; both exports; native-preview-e2e whole;
      docs-zone build; the task gate.

### Task X2: The catalog to Expo 56, one React per bundle

**Files:**

- Modify: `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `package.json` of native-ui and both previews (and any other
  `react` declarer in the native set; `registry-native-ui-docs-zone` stays on the web's), `packages/native-ui/jest.resolver.cjs`,
  `packages/native-ui/src/test-setup.ts`, both `metro.config.js`, `.github/dependabot.yml`,
  `packages/native-ui-docs-web/src/constants/native-preview-device.ts` and the `58.0.0` literals of
  `native-ui-docs-web/src/lib/native-preview.spec.ts`, `registry-native-ui-docs-zone-e2e/src/native-preview.spec.ts`
  and `native-ui/src/preview/preview-url.spec.ts`
- Create: `packages/native-ui/src/build/react-versions.spec.ts`

**Interfaces:**

- Produces: `catalogs.expo` on SDK 56, with `react`, `react-dom`, `react-test-renderer` 19.2.3 and `test-renderer`
  1.2.0. `@types/react` stays. `@testing-library/react-native` stays 14.1.0 (past nx's ~13.2.0, as before);
  `react-native-svg` 15.15.4 as Expo bundles, past nx's 15.12.1. Metro sends `react`, `react/*`, `react-dom`,
  `react-dom/*` to the app's copy whatever file asks.

- [ ] **Step 1 (red):** `react-versions.spec`: native-ui and both previews resolve React 19.2.3 and
      `react-native`'s peer admits it; no importer of the native set names 19.3.x. The `EXPO_GO_SDK` spec goes red
      by itself when the catalog moves.
- [ ] **Step 2:** edit the catalog and manifests; drop the 58 entries from the lockfile (the auto-installed
      optional peers too) and install in full with pnpm 10.33.0. List duplicates (`metro*`, `ob1`, `hermes-*`,
      `cssom`, `expo@56`, `react-native@0.85.3` peer variants); a stray peer variant on React 19.3.1 is traced with
      `pnpm why` and its peer declared where an importer of the native set holds it.
- [ ] **Step 3:** Jest: `react-native-worklets/jest/resolver`; `test-setup` typings; reduce-motion mocks
      returning `{ remove }` become an `EmitterSubscription`.
- [ ] **Step 4:** Metro's React resolution in both apps. Red: a spec over the export output finds 19.3.1 once a
      workspace package imports React (add the import for the red, then remove it).
- [ ] **Step 5:** the floor target drops its aliases (native-ui is the floor) and keeps all 16 trees;
      `.github/dependabot.yml` from the check's `--write`.
- [ ] **Gate (nothing taken from the trial):** native-ui test, typecheck, 16 trees; previews' typecheck, test and
      both exports; `expo export` for ios and android of both; native-preview-e2e in three browsers; docs-zone build,
      `wrangler:build` and its e2e; native-ui-docs-web test; the task gate. The lockfile's web importers are
      unchanged, and `ui:test` and the three zone builds are green. Drawing: every native demo in Vega light and
      dark, both engines, captured before and after by one script (58 then 56), each difference looked at.

### Task X3: What an install takes

**Files:**

- Modify: `packages/native-ui/tools/build-registry.mts`, `packages/native-ui/src/build/emit.spec.ts`,
  `packages/native-ui/registry.json` (charts)

**Interfaces:**

- Produces: each dependency named in `expo/bundledNativeModules.json` is emitted with that version; `PINNED_RANGES`
  wins.

- [ ] **Step 1 (red):** `pins every native package an item installs to the SDK the registry is built on`; `no item
      lists devDependencies`.
- [ ] **Step 2:** pins. One registry cannot serve SDK 56 and 58 (Reanimated 4.3.1 wants RN 0.81-0.85, 4.8.0 wants
      0.87-0.89), so the docs state SDK 56 as the supported SDK (X4).
- [ ] **Step 3:** recheck shadcn-ui/ui#11275 (open on 2026-12-01). While it is open, items keep their pins; if it
      has closed, read what shipped and report whether the pins can go.
- [ ] **Step 4:** charts: `shadcn add` passes `-- -D` and `expo install` refuses it, so `@types/d3-scale` and
      `@types/d3-shape` move to `dependencies`, pinned to native-ui's.
- [ ] **Step 5:** install check in two scratch apps outside the repo (`expo-template-blank-typescript@56`,
      NativeWind and Uniwind, npm, then pnpm 10): all non-theme items in two adds from a local server of `dist/r`,
      devDependencies untouched; `tsc --noEmit` 0; `expo export` ios, android, web. Also one add in an nx monorepo
      app. Report an SDK 58 app's result.
- [ ] **Gate:** the task gate; `registry.spec`; docs-zone build.

### Task X4: What names 58

**Files:**

- Modify: `packages/native-ui-docs-web/content/native/docs/installation.mdx`, the READMEs and `AGENTS.md` lines
  that say "opens in Expo Go", `packages/native-ui-docs-web/src/constants/native-preview-device.ts`
  (`EXPO_PROJECT_IDS` null for both engines), `.github/workflows/cd.yml` (the `eas:update` job), the docs page that
  held the QR, live specs and plans that state a current fact (dated history stays)

- [ ] **Step 1:** grep `58`, `0.88`, `Reanimated 4.8`, `19.3` over tracked docs; list kept lines with the reason.
- [ ] **Step 2:** installation: `create-expo-app@latest --template blank-typescript@sdk-56` (read the template's tag
      first); "Expo SDK 56 runs Reanimated 4"; a minimum line: Expo SDK 56, React Native 0.85, React 19.2.
- [ ] **Step 3:** the docs QR is hidden and the CD `eas:update` job stops; the page that showed the QR says why
      (the store's Expo Go opens SDK 58 only) and shows no broken QR. `native-docs.spec` e2e and docs tests.
- [ ] **Step 4:** issue #152: prepare a comment for the owner to post (its 2026-11-24 comment says 0.88 stays).

## Phase A: the bridge, the content and a minimal host

Phase A ends with Task F1, the content CSS, because Phase D and every later task edits `editor-content.tsx`.

### Task A1: The web editors draw content only for a host (landed)

Landed before the families; its `editor.tsx` is `document/react/document-editor.tsx` now.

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

- Create: `packages/ui/registry/bases/base-ui/editor/native/content-bridge.ts`, `chrome-commands.ts`,
  `chrome-source.ts`, `chrome-host.tsx`, `document/features/image/image-words.ts`, `document/features/link/link-href.ts`
- Modify: `document/react/document-editor.tsx`, `profiles/email/email-editor.tsx`, `profiles/sms/sms-editor.tsx`
  (each takes `onChromeSource` and wraps its content in `ChromeHostProvider`), `document/features/image/image.tsx`
  and `document/features/link/link.tsx` (re-export what moved), `packages/ui/registry.json` (the new files),
  `packages/editor-core/src/document/core/command/built-in-commands.ts` and its spec (`undo`, `redo`)
- Test: `.../editor/native/content-bridge.browser.spec.tsx`, `.../editor/native/chrome-host.browser.spec.tsx`,
  a closure-imports spec beside `content-bridge.ts`

**Interfaces:**

- Consumes: `IEditor` (`can`, `run`, `isActive`, `getSelection`, `getJSON`, `onChange`, `onSelectionUpdate`) and
  A1's `ChromeCommand`.
- Produces:
  - `interface ContentSnapshot { revision: number; doc: DocJSON; deltas: readonly Delta[]; selection: EditorSelection; focused: boolean; active: Record<string, boolean>; can: Record<string, boolean> }`.
    `deltas` holds every delta `IEditor.onChange` delivered since the previous snapshot, in order. Task B4 adds
    the remaining fields.
  - `interface ChromeCommandSpec { key: string; name: string; args?(editor: IEditor): unknown }`, and
    `CHROME_COMMANDS: readonly ChromeCommandSpec[]`: marks as `toggleMark { name }` (`toggleMark:bold`, ...),
    `setTextAlign:<align>`, `setParagraphSize:<size>`, block types (`setParagraph`, `toggleHeading { level }`,
    `toggleBulletList`, `toggleOrderedList`, `toggleTaskList`, `toggleBlockquote`), `undo`, `redo`.
    `snapshot.can[key] = editor.can(name, args?.(editor))`; a command with no `can` of its own is always true.
  - `interface ChromeSource { slash(): readonly SlashItem[]; blockMenu(): readonly BlockMenuItem[]; variables(): readonly VariableDeclaration[]; value(): JSONValue | null; problems(): readonly ProfileProblem[] }`.
    The slash and block-menu items, presets, declarations, the profile and its messages live inside the editors,
    not on `IEditor`, so `DocumentEditor`, `EmailEditor` and `SmsEditor` take `onChromeSource?(source: ChromeSource)`
    and call it in host mode once the editor is ready.
  - `ChromeHostProvider({ chrome, request })` and `useChromeHost()` in `chrome-host.tsx`. Each editor wraps its
    content in it; React context crosses `createPortal` and Tiptap's node view portals, so a node view's sender
    (B2, C2, C3, D2, E1, E2) calls `useChromeHost().request`.
  - `createContentBridge(editor: IEditor, options: { source: ChromeSource; emit(snapshot: ContentSnapshot): void; frame?(callback: () => void): void }): ContentBridge`.
  - `interface ContentBridge { run(command: ChromeCommand): boolean; dispose(): void }`. `run` of a name the
    registry does not know returns false and never throws in the WebView. Email and SMS own `value` on the web, so
    the bridge applies none: `EditorContent` keeps the last value that is not an echo and passes that one down
    (A4).
  - `DEFAULT_IMAGE_WORDS` and `ImageWords` in `image-words.ts`, `linkHref` in `link-href.ts`, each re-exported
    where it was and listed in `registry.json`.
  - editor-core: `undo` and `redo` commands, each with `can`.

- [ ] **Step 1: Write the failing specs** against a real `createDocumentEditor`, typing with `userEvent`:
  - `sends one snapshot per frame however many transactions it holds`: typing `abc` inside one held frame
    produces one emit whose `doc` text is `abc`.
  - `carries every delta of the frame`: in that emit, `deltas` equal, in order, the deltas `IEditor.onChange`
    delivered while the frame was held, and a selection-only frame carries none.
  - `reports what each chrome command can do at the caret`: in a heading, `can['setParagraphSize:lead']` is
    false, and in a paragraph it is true.
  - `runs a command by name and reports the result`: `run({ name: 'toggleMark', args: { name: 'bold' } })` makes
    the next snapshot's `active['toggleMark:bold']` true; email bold is checked through the same key.
  - `answers false for a command the registry does not know`.
  - `undoes and redoes as commands`.
  - `a node view inside a host-mode email editor reaches the host`, in `chrome-host.browser.spec.tsx`.
  - `no closure module a non-DOM native file imports reaches react-dom, @tiptap or a .tsx`: a walk over the imports
    of `image-words.ts`, `link-href.ts`, `upload.ts`, `layout-words.ts` and `protocol.ts`.
  - editor-core `built-in-commands.spec.ts`: `undo` and `redo` run and report `can` (red: `UnknownCommandError`).
- [ ] **Step 2: Run.** Expected: FAIL, the modules do not exist.
- [ ] **Step 3: Implement.** Use `requestAnimationFrame` as the default `frame`, and `revision` as a counter per
      bridge. Snapshot producers that later tasks fill live one per file under `native/snapshot/` (B4).
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(editor-core): undo and redo as commands`, then
      `feat(ui): bridge the editor's state to a native host`.

### Task A3: The web closure, emitted for native

**Files:**

- Create: `packages/native-ui/src/build/web-closure.ts`, `web-closure.spec.ts`
- Modify: `packages/native-ui/tools/build-registry.mts`, `packages/native-ui/package.json` (`build-registry`
  inputs add `{workspaceRoot}/packages/ui/src/build/style-source.ts`, `packages/ui/registry/bases/base-ui/**/*`
  without specs and `packages/ui/package.json`; devDependencies: the closure's packages, `react-dom`,
  `@types/react-dom`, `@zeroxsolutions/editor-core`), `pnpm-workspace.yaml` and the lockfile (each package now has a
  second declarer), `packages/native-ui/tsconfig.lib.json` (excludes `src/registry/components/editor/**` and
  `src/registry/lib/editor-*`, whose emitted copies `tsconfig.examples.json` checks), `tsconfig.spec.json` (lib
  `dom`)

**Interfaces:**

- Consumes: the web closure as written; its slots stay, and F1 compiles the sheets over them.
- Produces:
  - `webClosure(entries: readonly string[], uiRoot: string): { files: readonly string[]; packages: readonly string[] }`.
    It parses (never matches by pattern) the `@/registry/bases/base-ui/...` and relative imports from the entries,
    single- and double-quoted, and returns every reachable file and every bare package import (subpaths folded to
    their package).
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
  - `keeps every slot the style's sheet draws`: the per-style copies differ in `content-style.ts` only.
  - `a type error in the emitted closure turns typecheck red`: break a type there, `tsconfig.examples.json` fails.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, and in `build-registry.mts` write the closure of the entries
      (`editor/native/*.ts`, `document/react/{document-editor,document-viewer}.tsx`,
      `profiles/email/email-editor.tsx`, `profiles/email/email-preview.tsx`, `profiles/sms/sms-editor.tsx`,
      `document/features/index.ts`, `document/features/presets/index.ts`, `document/uploads/index.ts`) and
      `content-style.ts` into each `dist/src/<engine>-<style>/components/editor/web/`. The closure is read once and
      written 16 times; measure the target's time before and after. Leave `emitSource` alone: these files never
      pass through the native slot translation. `aliasImports` leaves `@/` alone, so the same import works
      emitted.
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
- Create: `packages/native-ui/src/registry/lib/family-context.ts` (the web's, React Native free)
- Modify: `packages/native-ui/src/examples/index.ts`, the `package.json` of both preview apps (add `react-dom`
  and the closure's packages), both `metro.config.js`, and `pnpm-workspace.yaml` (each closure package these add
  a declarer of moves to the catalog)

**Interfaces:**

- Consumes: A1, A2, and A3's `CONTENT_STYLE`.
- Produces:
  - `EditorContent` (`'use dom'`; `function EditorContent` and `export default EditorContent;` at the foot). Props:
    - `{ kind: 'document' | 'email' | 'sms' | 'viewer'; value: JSONValue; echoOf: number | null; epoch: number; config: ContentConfig; style: string; theme: 'light' | 'dark' }`.
      For `'document'`, `value` is the initial content only. Write all four kinds here, so E1, E2 and E3 add none.
    - Top-level function props: `onSnapshot(snapshot: ContentSnapshot): void`, `onRequest(request: ChromeRequest): void`,
      `onContentReady(): void`.
    - Imperative handle (`useDOMImperativeHandle`): `run(...args: JSONValue[]): void`, called as
      `run(name, args ?? null)`; `DOMImperativeFactory` refuses a typed `run(name, args?)`, so a wrapper in
      `lib/editor-bridge.ts` types it and drops a call made before the content registers the handle.
    - Also `dom?: DOMProps`, set to `{ hideKeyboardAccessoryView: true, contentInsetAdjustmentBehavior: 'never' }`,
      or iOS draws its own bar between the keyboard and the toolbar.
    - The content renders `<DocumentEditorContent />` only (a childless `DocumentEditor` also mounts
      `DocumentEditorBlockMenu`); SMS `<SmsEditorContent />` without its footer, or the meter is drawn twice;
      email `EmailEditorContent` and `EmailEditorFooter`. For email and SMS it keeps the last value with
      `echoOf: null` and passes only that one to the web editor.
  - Ready handshake: the DOM file calls `onContentReady` in an effect after mount, and again after a reload.
    `useEditorBridge` answers each with a new `epoch`, which renders the native side again and so sends every
    prop. From the second ready on, `value` (and for `'document'` the initial content) is the last snapshot's
    document with `echoOf` null; undo history, selection and uploads in flight are lost, and uploads are aborted.
  - `content-features.ts`: `export const contentFeatures: EditorFeature[] = []` and
    `export const contentBlocks: (EmailBlockDefinition | Block)[] = []`. The DOM content merges the features after
    the named standard ones and adds `contentBlocks` to the profile it was sent, since `EmailEditor` throws
    `editor.profile.block_not_in_profile` unless the profile holds each definition, and a definition holds
    functions.
  - Metro's one-React `resolveRequest` is X2's. A4 adds `react-dom` to each preview app's dependencies, which the
    DOM closure imports and nothing native did, so X2's resolve now has a `react-dom` to send to.
  - `useEditorBridge(options: { value?: JSONValue; initial?: JSONValue }): EditorBridge`, where
    `EditorBridge { contentRef; snapshot: ContentSnapshot | null; run(name: string, args?: JSONValue): void; can(key: string): boolean; isActive(key: string): boolean; request: ChromeRequest | null; dismissRequest(): void; contentProps }`.
    `initial` is sent once as `value` and never applied again. `contentProps` holds `value`, `echoOf`, `epoch`,
    `style` (`CONTENT_STYLE`), `theme` (`lib/color-scheme`), `onSnapshot`, `onRequest` and `onContentReady`.
    `echoOf` follows the echo rule of the recon's point 6. `EditorPanelName` is fixed here, so B1 and B2 agree on
    it.
  - The `DocumentEditor` family: `DocumentEditor({ content, editable, features, onChange, onReady, blockMenuLabel, gripLabel, children })`,
    the root, holding the bridge in its context, and `DocumentEditorContent`, which mounts `EditorContent`. B1-D1
    add the other parts. `onChange` receives each delta of each snapshot's `deltas`, and `onReady` receives
    `{ run, can, getJSON(): DocJSON | null }`, where `getJSON` returns the last snapshot's document.

- [ ] **Step 1: Write the failing specs:**
  - jest `editor-bridge.spec.tsx`. A fake content component records `run` calls and pushes snapshots through
    `onSnapshot`:
    - `hands a snapshot's deltas to onChange once per snapshot`, and a snapshot with no deltas calls nothing;
    - `passes the revision of the snapshot whose document the host echoes`: a test host sets `value` to the doc
      object it was handed, and `contentProps.echoOf` equals that snapshot's revision;
    - `marks a host's new document as no echo`, including a `structuredClone` of an emitted one;
    - `applies an older document restored after a newer one was acknowledged`, for an object and for a string;
    - `sends what changed while the content was loading`;
    - `sends the last document again after the content reloads`;
    - `drops a command sent before the content is ready`;
    - `one React in each web export`: a spec over each export, the DOM bundle included, finds one React version
      string, 19.2.3. It holds what X2 landed once the closure brings `react-dom` in.
  - e2e `document-editor.spec.ts` over `openDemo(page, 'document-editor-demo')`:
    - `typing in the content reaches the host's onChange`: the demo counts the words of `getJSON()` on each
      `onChange`, and reads `3 words` after typing `one two three` into `getByRole('textbox')`.
- [ ] **Step 2: Run** both. Expected: FAIL.
- [ ] **Step 3: Implement.** The DOM file renders the web `DocumentEditor` with `chrome='host'`, the named
      features plus `contentFeatures`, and a `createContentBridge` started in `onReady`. The demo shows the word count and a
      Save button that writes `getJSON()` into a read-only text, which later e2e specs read.
- [ ] **Step 4: Run** the jest specs and the e2e spec. Expected: PASS.
- [ ] **Step 5: Export check.** `expo export --platform ios` and `--platform android` of both previews succeed and
      print `DOM Bundled editor-content.tsx`. Never `eas update` from a branch: it publishes to the live channel.
      What a device shows is in the spec's list of what the suites do not verify.
- [ ] **Step 6: Commit** `feat(native-ui): edit a document in a DOM component`.

### Task F1: The content CSS, compiled per style

**Files:**

- Create: `packages/native-ui/src/build/content-css.ts`, `content-css.spec.ts`
- Modify: `build-registry.mts` (write `components/editor/web/content.css` per style), `editor-content.tsx`
  (`import '@/components/editor/web/content.css'`; the content root and a portal container inside it carry
  `style-<style>`, and `theme` toggles `.dark` on both without a reload), `packages/native-ui/package.json`
  (`tailwindcss` 4 from `catalog:` in native-ui only, since the previews hold 3.4 under NativeWind and 4 under
  Uniwind; `@tailwindcss/postcss`, `tw-animate-css`, `@tailwindcss/typography`, `katex`, `shadcn`,
  `@fontsource-variable/geist`), a `*.css` module declaration in native-ui, also emitted, as the previews'
  `css.d.ts`

**Interfaces:**

- Consumes: A4's `style` and `theme` props.
- Produces: `compileContentCss(style: Style, closureRoot: string): Promise<string>`. It runs Tailwind 4 in one
  compile over `base-ui/styles.css` (tokens, `tailwindcss`, `tw-animate-css`, `shadcn/tailwind.css`, Geist), then
  `editor/styles.css`, then upstream's and zui's `style-<style>.css` (the order of `packages/ui/test/visual.css`,
  since slots `@apply` utilities of the first), with `@source` on the closure only, light and dark. Every rule is
  scoped under `.style-<style>`; preflight and tokens are rewritten to that root. `@property`, `@keyframes` and
  `@font-face` stay global and are identical in the eight outputs. Every portal of the closure (tooltips, the
  remaining popovers, drag images) mounts in the content root's portal container through one provider, or it
  is unstyled. KaTeX's fonts and Geist are inlined as woff2 (an item cannot ship binary files); measure the size.

- [ ] **Step 1: Write the failing specs:**
  - `keeps each style's rules on its own root`: compile vega and lyra; no rule of the vega output matches an
    element under a `.style-lyra` root, and the reverse.
  - `reaches nothing outside the content root`: no selector in the output starts at `html`, `body` or `*`
    outside the root. This keeps the export page's React Native Web styles unchanged.
  - `keeps @property, @keyframes and @font-face global and equal in the eight outputs`.
  - Browser: `a tooltip in the content is drawn in the style`: it mounts inside the content root.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement**, reading `@tailwindcss/postcss`'s docs first.
      **Step 4: Run.** Expected: PASS. The look itself, per style and theme, is checked by Task G3.
- [ ] **Step 5: Export check.** Export both previews and confirm `content.css` reaches the content unchanged by
      `withNativeWind` and by Uniwind's Metro, which wraps CSS too (the first open risk). If it does not, exclude
      `components/editor/web/**` from that engine's input in `metro.config.js` in this task.
- [ ] **Step 6: Commit** `build(native-ui): compile the editor content's CSS per style`.

## Phase B: the keyboard toolbar, the sheets and the protocol

### Task B1: The toolbar above the keyboard

**Files:**

- Create in `packages/native-ui/src/registry/components/editor/`: `editor-toolbar.tsx` (the shared `EditorToolbar`
  family), `editor-keyboard-dock.tsx`, and their specs
- Modify: `document-editor.tsx` (the `DocumentEditorToolbar` part), `packages/ui/.../editor/profiles/messages.ts`
  (keys for undo, redo and block type, English defaults; the web unchanged), `native/content-bridge.ts`
  (`toolbarItems`)

**Interfaces:**

- Consumes: `EditorBridge`, through the `DocumentEditor` root's context.
- Produces:
  - `EditorToolbar({ label, children })` with `EditorToolbarItem`, `EditorToolbarGroup`, `EditorToolbarSeparator`,
    `EditorToolbarTrigger`, as the web's parts. It takes its own `label`, as the web `EditorToolbar` does:
    `FloatingToolbar` is a `group` that requires a name and takes no arrow keys, and `ProfileEditorMessages` holds
    no toolbar name.
  - `DocumentEditorToolbar({ onOpen(panel: EditorPanelName) })`, drawing `EditorToolbar` from the snapshot's
    `toolbarItems: MenuItemSnapshot[]`, whose titles A2's source reads from the content, so the words come from
    the content. `messages: Partial<ProfileEditorMessages>` holds words for `bold`, `italic`, `link` and `layout`
    only; undo, redo and block type get new keys here.
  - `EditorKeyboardDock({ children })`: sits on `useAnimatedKeyboard().height`, or at the bottom safe-area inset
    when the keyboard is down. `useAnimatedKeyboard` is deprecated in 4.3.1 in favour of
    `react-native-keyboard-controller` and still exported: keep it here. A childless `DocumentEditor` puts the
    toolbar in the dock; a host may place `DocumentEditorToolbar` in a screen header instead.

- [ ] **Step 1: Write the failing component specs.** A fake `EditorBridge` records `run` calls and holds a
      snapshot:
  - `presses Bold to run toggleMark`: `userEvent.press(getByRole('button', { name: 'Bold' }))` records
    `[['toggleMark', { name: 'bold' }]]` (read the part's role first: a `Toggle` in a `ToggleGroup` may be
    `radio`).
  - `shows a mark active at the caret as pressed`: `active['toggleMark:bold']` makes the Bold toggle
    `toBeSelected()`.
  - `disables a command the caret cannot take`: `can.undo` false makes `toBeDisabled()`.
  - `opens the slash menu from its key`: `onOpen` is called with `'slash'`.
  - `names every control in the host's words`: with `messages.bold = 'Gras'`, the button is found by `'Gras'`.
  - `a host places the toolbar in its header`: a `DocumentEditor` with children holding a header with
    `DocumentEditorToolbar` and `DocumentEditorContent` draws one toolbar, in the header, and Bold still runs.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Use Reanimated's `useAnimatedKeyboard`, so no new dependency; its Jest mocks are
      Reanimated's. The order of the controls follows the spec's list.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): ride the editor's toolbar above the keyboard`.

### Task B2: Panels that are sheets on a phone and popovers on a tablet; block type, align, colour, link

**Files:**

- Create in `packages/native-ui/src/registry/`: `hooks/use-editor-layout.ts`,
  `components/editor/editor-panel.tsx`, `block-type-panel.tsx`, `align-panel.tsx`, `color-panel.tsx`,
  `link-panel.tsx` (all under `components/editor/`), and their specs
- Modify: `packages/ui/.../editor/native/protocol.ts` (`{ type: 'link'; href: string | null; target: string | null; problems: string | null; rect: ContentRect }`),
  `content-bridge.ts` (`active` gains `textColor:<token>` and `textBackground:<token>`; `ContentSnapshot` gains
  `link: { href: string | null }`; commands `setLink { href }`, `unsetLink`, and for email `applyLink`, which
  selects the target, then `setEmailLink`, `unsetEmailLink` or `setButtonLink { href }`),
  `profiles/email/email-editor.tsx` (in host mode it subscribes `onEmailLinkRequest` of
  `profiles/email/kit-context.ts` and asks for `link`; `email-link-popover.tsx` is not mounted there), and
  `.../editor/native/chrome-host.browser.spec.tsx`. The document's `document/features/link/link.tsx` has no
  popover (its bubble item runs `setLink` with no href), so for the document the toolbar's Link opens the panel.

**Interfaces:**

- Produces:
  - `useEditorLayout(): { size: 'phone' | 'tablet'; sideBySide: boolean }`. `size` is `'tablet'` at
    `useWindowDimensions().width >= 640`; `sideBySide` is true on a tablet with `width > height`.
  - `EditorPanel({ open, onOpenChange, title, anchor: ContentRect | null, holdsFocus = true, children })`: a
    bottom `Drawer` on a phone, a `Popover` at `anchor` (window coordinates) on a tablet. The native `Popover` has
    no anchor prop and measures its trigger, so `EditorPanel` lays an absolute, empty `PopoverTrigger` at `anchor`
    and opens it with `open`; a moved anchor closes and reopens it. `holdsFocus: false` draws a non-modal panel
    above the keyboard dock on a phone and at the anchor on a tablet, for the slash and variable menus.
  - `ColorPanel({ bridge, messages })` runs `setTextColor` and `setTextBackground` with `{ token }` for the
    tokens `COLOR_TOKENS` exports from `@zeroxsolutions/editor-core`, plus `null` for none.
  - Layout tokens come from `@zeroxsolutions/editor-core/template/layout/index` (the package has no root export);
    they include `default`, which a panel sends as `null`.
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
  - `link: applies a typed address and refuses one that is not a web address`: a `javascript:` address for both
    the document (`linkHref` from A2's `link-href.ts`, never `link.tsx`: http, https, mailto, tel and a path) and
    email (`hrefProblems` from `editor-core/template/index`, which also allows a declared `{{url}}` variable), and
    an undeclared variable for email. The refusal message shows and nothing is run.
  - `a non-modal panel leaves the focus where it was`.
  - Browser, in `chrome-host.browser.spec.tsx`: `asks the host for the link panel with the link at the caret`,
    with a `rect`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, reusing the web's link address checks rather than writing a second one. The state
      of an open panel lives in its parent, since `Drawer` and `Popover` are different trees.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): open the editor's panels as sheets or popovers`.

### Task B3: Assemble the chrome in DocumentEditor

**Files:**

- Create in `packages/native-ui/src/registry/`: `components/editor/editor-panels.tsx`, `lib/editor-anchor.ts`,
  `components/editor/document-editor.spec.tsx`, `lib/editor-anchor.spec.ts`
- Modify: `components/editor/document-editor.tsx`, `apps/native-preview-e2e/src/document-editor.spec.ts`

**Interfaces:**

- Consumes: A4's `EditorBridge` and `DocumentEditor`, B1's `DocumentEditorToolbar` and `EditorKeyboardDock`, B2's
  panels and `EditorPanel`.
- Produces:
  - `anchorOf(rect: ContentRect, content: LayoutRectangle): ContentRect`: a request's WebView rect offset by the
    content's layout, in window coordinates.
  - `EditorPanels({ bridge, messages, open: EditorPanelName | null, onOpenChange(panel: EditorPanelName | null): void })`.
    It opens the panel `bridge.request` names, or the one the toolbar's `onOpen` names, in an `EditorPanel`
    anchored at `anchorOf(request.rect, ...)`, and calls `bridge.dismissRequest()` on close. Its `PANELS` table
    maps a panel name to its component; B4 writes every row, each a lazy stub in its own file, and a task fills
    its file.
  - A childless `DocumentEditor` mounts `DocumentEditorContent`, then `DocumentEditorToolbar` in
    `EditorKeyboardDock`, then `EditorPanels`. `EmailEditor` and `SmsEditor` (Phase E) do the same with their own
    parts.

- [ ] **Step 1: Write the failing specs:**
  - jest `editor-anchor.spec.ts`: `offsets a request's rect by the content's layout`.
  - jest `document-editor.spec.tsx`, with `editor-content` replaced at its module boundary by a fake that records
    `run` and pushes snapshots and requests:
    - `pressing Bold on the toolbar runs toggleMark in the content`;
    - `a host placing the toolbar in its header still opens the panels`, by real input;
    - `opens the panel the content requests and dismisses the request on close`: a `link` request shows the
      dialog named Link, and closing it clears `bridge.request`;
    - `opens the panel the toolbar's key names`: pressing Colour shows the colour dialog.
  - e2e `document-editor.spec.ts`: `Bold on the native toolbar bolds the selected word`: type `one`, select it
    with Shift+Home, press Bold, and the textbox holds a `strong` with text `one`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): assemble the document editor's chrome`.

### Task B4: Protocol and snapshot fields as typed stubs

**Files:**

- Modify: `packages/ui/registry/bases/base-ui/editor/native/protocol.ts`, `native/content-bridge.ts`,
  `packages/native-ui/src/registry/components/editor/editor-panels.tsx`
- Create: one producer file per field under `packages/ui/.../editor/native/snapshot/`, one lazy panel stub per
  panel name in native-ui; split `chrome-host.browser.spec.tsx` into `chrome-host-<request>.browser.spec.tsx`, so
  C and D do not collide

**Interfaces:**

- Produces, so that Tasks C1 to E1 each fill only their own producer file and command:
  - `ChromeRequest` gains `{ type: 'block-menu'; pos: number; rect: ContentRect }`,
    `{ type: 'block-toolbar'; pos: number; kind: 'image' | 'columns' | 'table' | 'section' | 'code'; rect: ContentRect }`,
    `{ type: 'upload'; pos: number; slot: string; accept: string; rect: ContentRect }`,
    `{ type: 'address'; pos: number; slot: string; value: string; rect: ContentRect }`, and
    `{ type: 'variable'; query: string; rect: ContentRect }`.
  - `interface MenuItemSnapshot { id: string; label: string; group?: string; keywords: readonly string[]; description?: string; separatorBefore?: boolean; destructive?: boolean; checkbox?: boolean; disabledReason?: string; active?: boolean; can: boolean }`.
    An item's `icon` is a React node on the web, so native maps `id` to an icon. Block items whose `visible` is
    false are left out and `items` are expanded, as `DocumentEditorBlockMenu` does.
  - `interface BlockLayoutAtCaret { pos: number; type: string; align?; width?: number | 'full'; spaceBefore?; spaceAfter?; columns?: { ratio: number[]; lanes?; valign? }; table?: { columnWidths: number[] | null }; section?: { background?; padding?; width? } }`,
    read from the attrs themselves (`layoutProps(attrs)` returns `data-*` strings and a CSS variable).
  - `interface PresetSnapshot { id: string; label: string; description: string; keywords: readonly string[]; can: boolean }`.
  - `ContentSnapshot` gains `slashItems: readonly MenuItemSnapshot[]` (C1), `blockMenu: readonly MenuItemSnapshot[]`
    (C2), `layout: BlockLayoutAtCaret | null` (C3), `presets: readonly PresetSnapshot[]` (D1),
    `body: string | null` and `variables: readonly VariableDeclaration[]` (`name`, `label`, `type`) (E2),
    `blocks: EditorEmailBlock[] | null` and `problems: readonly ProfileProblem[]` (E1).
  - In `native/snapshot/<field>.ts`, one producer per field, each `(context: SnapshotContext) => <field type>` and
    returning the empty value until its task: `slashItemsOf`, `blockMenuOf`, `layoutOf`, `presetsOf`,
    `smsBodyOf`, `variablesOf`, `emailBlocksOf`, `problemsOf`.
    `SnapshotContext { editor: IEditor; source: ChromeSource; slashQuery: string | null; presetQuery: string }`.
  - Bridge commands, each a stub returning false until its task: `insertSlashItem({ id })` (C1),
    `setPresetQuery({ query })` and `insertPreset({ id, level })` (D1).

- [ ] **Step 1: Add the types and stubs.** No behaviour changes, so no new spec.
- [ ] **Step 2: Run** the task gate: `ui:typecheck` alone misses the zones. Expected: PASS.
- [ ] **Step 3: Commit** `feat(ui): declare the native protocol's requests and fields`.

## Phase C: blocks, menus and layout

### Task C1: The slash menu

**Files:**

- Create: in `packages/native-ui/src/registry/components/editor/`, `editor-menu.tsx` (the shared `EditorMenu`
  family: `...List`, `...Item`, `...Empty`) and its spec
- Modify: `document-editor.tsx` (the `DocumentEditorSlashMenu` part), `native/snapshot/slash-items.ts` and
  `insertSlashItem` only, the `slash` panel file
- Test: `.../editor/native/content-bridge.browser.spec.tsx`

**Interfaces:**

- Consumes: B4's `MenuItemSnapshot` and `slashItems`.
- Produces: `DocumentEditorSlashMenu()`, a non-modal `EditorPanel` (`holdsFocus: false`) over `EditorMenu`.
  `slashItemsOf` filters with `filterSlashItems` plus `editor.can(item.command, item.args)`, ordered by
  `groupByHeading` (all from `editor-core/document/ui/index`), so native filters nothing. SMS slash items are
  variables (`smsSlashItems`). `insertSlashItem` deletes `triggerQuery('/')` first, as `SlashMenu.select` does.

- [ ] **Step 1: Write the failing specs:**
  - Browser: `lists the slash items the features offer, filtered as the web filters`. After typing `/tab`, the
    ids equal those the web `SlashMenu` shows for the same features and query, read from that component's items,
    not from a list written here.
  - Browser: `inserts a slash item by id and removes the typed query`.
  - jest: `lists the items the content sends, in its order`.
  - jest: `runs insertSlashItem with the pressed item's id`.
  - jest: `closes when the content sends slash-closed`.
  - e2e: `typing goes on while the slash menu is open`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): offer the slash menu as a native panel`.

### Task C2: The block menu, Move up and Move down

**Files:**

- Modify: `packages/editor-core/src/document/core/command/built-in-commands.ts` (a `moveBlock` command beside
  `duplicateBlock`, with spec), `packages/ui/.../document/features/standard/standard-ui.tsx` and
  `profiles/email/email-kit.ts` (Move up and Move down items; email words in `ProfileEditorMessages`),
  `packages/ui/.../document/react/document-editor.tsx` (the grip's click listener lives in
  `DocumentEditorBlockMenu` and runs only when it offers items, so host mode has none: the press test moves to
  `DocumentEditorContent`, and a tap on the grip sends `block-menu` in host mode), `native/snapshot/block-menu.ts`
  only (with `active` and `can` evaluated), the `block-menu` panel file, `chrome-host-block-menu.browser.spec.tsx`
- Modify in native-ui: `document-editor.tsx` (the `DocumentEditorBlockMenu` part over `EditorMenu`) and its spec.
  SMS has no grip.

**Interfaces:**

- Consumes: B4's `block-menu` request and `blockMenu` field.
- Produces: `moveBlock` with args `{ direction: 'up' | 'down' }`, acting on the picked block by the selection rule
  `duplicateBlock` and `deleteBlock` use, so the menu and it agree. It is one undo step, and `can` is false at
  either end of its parent and under an email's locked structure (kit rules). The request still sends `pos`.
  `DocumentEditorBlockMenu()` on native.

- [ ] **Step 1: Write the failing specs:**
  - editor-core: `moves a top-level block above its previous sibling`, `refuses to move the first block up`,
    `moves a block inside a column within its column only`, `is one undo step`.
  - ui browser: `the web block menu moves a block down`.
  - ui browser, in `chrome-host.browser.spec.tsx`: `asks the host for the block menu on a tap of the grip`:
    `userEvent.click` on the grip sends `{type:'block-menu', pos, rect}`.
  - jest: `lists the block's actions and runs the pressed one with its args`.
  - jest: `disables Move up on the first block`.
  - ui browser: `locked structure refuses moveBlock`.
- [ ] **Step 2: Run** each. Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Run** `pnpm nx test-visual @zeroxsolutions/ui` before and after: the web block menu's drawing
      changes by its two items only.
- [ ] **Step 6: Commit** in three parts: `feat(editor-core): move a block up or down`, then
      `feat(ui): move a block from the web block menu`, then
      `feat(native-ui): open the block menu as a native panel`.

### Task C3: Layout controls and touch in the content

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/layout-panel.tsx` and its spec
- Modify: `native/snapshot/layout.ts` only, the five senders of `block-toolbar` in host mode
  (`document/layout/block-toolbar.tsx`, `document/features/section/section-toolbar.tsx`,
  `document/features/columns/columns-toolbar.tsx`, `document/features/table/table-block.tsx`,
  `document/features/code-block/code-settings-menu.tsx`, with `kind: 'code'`),
  `packages/ui/registry/bases/base-ui/editor/styles.css` (hit areas of 44pt or more around width handles, column
  dividers and table borders, under `@media (pointer: coarse)` so they cover no text for a mouse), the `layout`
  panel file, `chrome-host-block-toolbar.browser.spec.tsx`; `can.setBlockLayout` needs args per option, so they
  go in `CHROME_COMMANDS` keys
- Test: `apps/native-preview-e2e/src/editor-layout.spec.ts`

**Interfaces:**

- Consumes: B4's `block-toolbar` request and `BlockLayoutAtCaret`.
- Produces: `LayoutPanel({ bridge, messages })` runs `setBlockLayout`, `setColumnsLayout`, `setTableLayout`,
  `insertSection` and `setSectionLayout` with the args editor-core's layout commands take.

- [ ] **Step 1: Write the failing specs:**
  - jest: `sets an image's alignment`, `sets full width`, `sets a two-column ratio`, `resets table widths`,
    `sets a section's padding`. Each asserts the recorded command and args.
  - jest: `offers only what the block takes`: an option is disabled where the snapshot's `can` is false.
  - Browser: `asks the host for the block toolbar when an image is selected`, with `kind: 'image'` and a `rect`;
    the same for a code block with `kind: 'code'`.
  - e2e (375 wide): `dragging an image's width handle sets its width in one undo step`. Drag with `page.mouse`,
    press Save, and the saved document's image `attrs.width` changed; tap Undo on the native toolbar, press Save,
    and it returns.
  - e2e, chromium only: `a touch drag of the width handle sets the width`, through CDP touch input, asserted on
    the saved document the same way.
  - e2e: `a press 20pt off the visible width handle still resizes`, with a coarse pointer emulated (`hasTouch`,
    chromium): the drag starts 20px outside the drawn handle, and the saved width changed.
  - e2e: `selecting a table opens the layout panel as a sheet`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Run** `pnpm nx test-visual @zeroxsolutions/ui` before and after, and
      `resize-handles.browser.spec`: unchanged.
- [ ] **Step 6: Commit** `feat(native-ui): set a block's layout from native controls`.

## Phase D: presets and uploads

### Task D1: Presets

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/editor-presets-panel.tsx` and its spec;
  `packages/ui/.../document/features/presets/presets-filter.ts` (the web panel's private `matches`, exported and
  imported back by `editor-presets-panel.tsx`)
- Modify: `native/snapshot/presets.ts`, `setPresetQuery` and `insertPreset` only, the `presets` panel file,
  `document-editor.tsx` (the presets panel beside the content when `sideBySide`), `content-features.ts`
  (`contentPresets`, a host's own presets),
  `packages/native-ui/src/examples/document-editor-demo.tsx` (presets on), `apps/native-preview-e2e/src/document-editor.spec.ts`

**Interfaces:**

- Consumes: B4's `PresetSnapshot` and `presets`, B2's `useEditorLayout`.
- Produces: `EditorPresetsPanel` with `EditorPresetsPanelHeader`, `...Search`, `...List`, `...Item`, as the
  web's. Its search, offered over more than six presets as on the web, runs `setPresetQuery` with `{ query }`,
  and `presetsOf` filters with `presets-filter.ts`, so native filters nothing. Listed: `can('insertPreset', { id, at: 0 })`;
  tappable: `can('insertPreset', { id, level: 'top' })`. Tapping runs `insertPreset` with `{ id, level: 'top' }`.
  Presets cross as ids of library presets; a host's own go in `content-features.ts` (the docs page says so, as
  the spec's anti-goal names features only). An item's `icon` is a node, so native maps the id. With
  `sideBySide` it is a side panel beside the content; otherwise it is an `EditorPanel`.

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
- Modify: every reader of `File` in `packages/ui/.../document/uploads/` (`upload-store.ts`: `UploadEntry.file`,
  `land(attrs, url, file, slot)`, `start` takes `UploadSource`; `upload.ts`: `uploadRefusal`, `acceptsFile`;
  `use-block-upload.ts`, `upload-status.tsx`, `simulated-upload.ts`), each taker's `request(file)` and `land`
  (`document/features/{image,file,media}`), `profiles/email/email-uploads.ts`, `upload-tabs.tsx` (sends `upload`
  in host mode), `chrome-host-upload.browser.spec.tsx`,
  `editor-content.tsx` (function props `onUploadBegin` and `onUploadCancel`; handle methods `uploadProgress` and
  `uploadSettled`), the `upload` panel file, `pnpm-workspace.yaml` (`expo-document-picker ~56.0.4`,
  `expo-file-system ~56.0.11` in `catalogs.expo`), the `package.json` of native-ui and both preview apps (from the
  catalog), both `app.json` (`NSCameraUsageDescription` through the image picker's plugin config),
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
  - Web: `bridgedUpload(port: { begin(id, source): void; cancel(id): void }): EditorUpload`, whose
    `begin(id, source)` uses the store's ids. Progress and settlement come back through the handle, keyed by `id`.
    `onUploadBegin` sends a pasted file as base64 JSON. A `preview` is revoked with `URL.revokeObjectURL` on
    release, except a `file:` one.
  - Messages cross as strings per file: native evaluates `messages.uploads` for a name when it begins an upload;
    for a paste the content sends name and size, and native answers the two strings before the entry is drawn.
  - `expo-file-system` 56 has the `File`/`Paths` API; `writeAsStringAsync` is under `expo-file-system/legacy`:
    read the installed types before writing the cache step.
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
    answers expo-image-picker's web input (unverified on 56: read it first), and the demo's simulated upload
    answers a `https:` address.
- [ ] **Step 2: Run** each. Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): upload from the device's pickers and pastes`. The docs page says a
      standalone app needs the camera usage string.

## Phase E: the SMS and email editors, the preview and the Viewer

### Task E2: The SMS editor

**Files:**

- Create: `packages/native-ui/src/registry/components/editor/sms-editor.tsx` (the `SmsEditor` family with
  `SmsEditorContent`, `SmsEditorToolbar`, `SmsEditorFooter`, `SmsEditorMeter`, as the web's) and its spec;
  `src/examples/sms-editor-demo.tsx`; `apps/native-preview-e2e/src/sms-editor.spec.ts`
- Create: `packages/native-ui/src/registry/components/editor/variable-menu.tsx` (`VariableMenu`) and its spec,
  which E1 uses as well; `packages/ui/.../editor/native/use-variable-requests.ts`
- Modify: `native/snapshot/sms-body.ts` and `native/snapshot/variables.ts` only, `profiles/email/email-editor.tsx`
  and `profiles/sms/sms-editor.tsx` (each mounts `use-variable-requests` in host mode),
  `chrome-host-variable.browser.spec.tsx`, the `variable` panel file, `packages/native-ui/src/examples/index.ts`

**Interfaces:**

- Consumes: B3's assembly, B4's `variable` request, `body` and `variables`.
- Produces: `SmsEditor(props)`, with the web's `SmsEditorProps`; `onChange(body: string)` fires from the
  snapshot's `body`, and `useEditorBridge({ value })` gives `echoOf` by string equality. `SmsEditorMeter` reads
  `measureSmsBody(body)` from `@zeroxsolutions/editor-core/profiles/index`, its words from `smsMeter`, going over
  from `problem({ kind: 'sms-segment-exceeded' })`, `maxSegments` 1 by default; it announces through
  `accessibilityLiveRegion` (Android) and `announceForAccessibility` (iOS). `measureSmsBody` pulls all of
  `profiles/core`: A2's import walk covers it, and Jest transforms `zod` and `remark*`.
  `VariableMenu` runs `insertVariable` with `{ name }`, from the declarations (`name`, `label`, `type`), in a
  non-modal `EditorPanel`. The web's `variable-menu.tsx` is the toolbar's picker and the `{{` trigger is
  `TriggerLayer` with `variableFeature`'s trigger, both unmounted in host mode, so `use-variable-requests.ts`
  sends `variable` by the trigger's own token rule (`composer/triggers`).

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
    them. On the export `pressSequentially` reaches the DOM directly and does not cross the WebView bridge, so the
    device case is in the spec's list.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): edit an SMS with a native counter`.

### Task E1: The email editor and its preview

**Files:**

- Create in `packages/native-ui/src/registry/components/editor/`: `email-editor.tsx` (the `EmailEditor` family,
  parts as the web's: `EmailEditorToolbar`, `EmailEditorTabs`, `EmailEditorContent`, `EmailEditorPreview`,
  `EmailEditorFooter`), `email-preview.tsx` (the `EmailPreview` family), `email-preview-frame.tsx` (`'use dom'`),
  and their specs
- Create: `packages/native-ui/src/examples/email-editor-demo.tsx`, `apps/native-preview-e2e/src/email-editor.spec.ts`,
  `packages/ui/registry/bases/base-ui/editor/native/round-trip.browser.spec.tsx`
- Modify: `native/snapshot/email-blocks.ts` and `native/snapshot/problems.ts` only, the web senders of `address`
  in host mode (`document/blocks/block-address-popover.tsx`, `profiles/email/email-address-popover.tsx`,
  `profiles/email/email-block-items.tsx`, `document/features/image/image.tsx`, `document/features/button/button.tsx`),
  `chrome-host-address.browser.spec.tsx`, the `address` panel file, `packages/native-ui/src/examples/index.ts`

**Interfaces:**

- Consumes: B3's assembly, B4's `address` request, `blocks` and `problems`, C1's and C2's requests, D2's
  `NativeUpload` and `UploadPanel`, E2's `VariableMenu`.
- Produces:
  - `EmailEditor(props: NativeEmailEditorProps)`. The props are the web's `EmailEditorProps`, minus
    `features`/`blocks` (host file), `renderBlockAdornment` (gone; the page's "Differences" says so) and
    `children` as DOM nodes (they are native parts), with `upload: NativeUpload`. `onChange(value)` fires from the
    snapshot's `blocks`. A childless `EmailEditor` puts `EmailEditorToolbar` in `EditorKeyboardDock`; a host may
    place it in a screen header.
  - `EmailPreview` with its parts; its frame is the DOM file, which renders the closure's `email-preview.tsx`
    (it answers `prefers-color-scheme`, adds the CSP nonce and reports its height), keeping
    `sandbox="allow-scripts"` with the nonce policy. A bare `srcDoc` iframe is not what the web draws.
  - `createEmailRenderer` uses `postcss`, which names Node modules; its `browser` field maps them off, unverified
    under Metro 56. Step 1 checks it before any UI.
  - The preview is beside the content when `sideBySide`, and behind `EmailEditorTabs` otherwise.

- [ ] **Step 0: Export check:** an iOS and an Android `expo export` of a file importing `createEmailRenderer`.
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
    on the web opens unchanged in host mode`, the reverse. Round trip through `fromEmailBlocks`/`toEmailBlocks`.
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
- Produces: `DocumentViewer({ doc: DocJSON; features?: readonly string[]; forcedMode? })`, its own family file.
  It is `EditorContent` with `kind: 'viewer'`, `CONTENT_STYLE` and the app's colour scheme, and
  `dom={{ matchContents: true }}`, so its height follows the document; 56 sets `containerStyle` from width and
  height, so `dom.style` pins the width to 100%. The web's `theme` (functions) does not cross; `forcedMode` does.
  A link in a static viewer, or tapped in a read-only editor, opens through `Linking`, never navigating the
  WebView.

- [ ] **Step 1: Write the failing e2e** `the viewer shows the document the editor saved, read only`: type, press
      Save, and the viewer section holds the text and no textbox. jest: `a link tapped in the viewer opens
      through Linking`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(native-ui): show a document read only`.

## Phase F: the registry items

### Task F2: The registry items in both engines

**Files:**

- Modify: `packages/native-ui/registry.json`, `src/build/web-twins.spec.ts`, `src/build/roles.ts`,
  `tools/build-registry.mts` (each editor item's `files` gain the closure under `~/components/editor/web/`,
  `content.css` and `content-style.ts`; its `dependencies` gain the closure's packages, versioned from
  `packages/ui/registry.json`'s items (they carry `@zeroxsolutions/editor-core@^0.2.0`), and native pins from
  `bundledNativeModules.json`, which pins `react-dom` to 19.2.3)

**Interfaces:**

- Consumes: A4's `content-features.ts`, which this task registers in `editor-content` as a file the host owns.
- Produces these items:
  - `editor-content` and `editor-chrome` as `registry:lib` (no role): the DOM file, the closure, `content.css`,
    `content-features.ts` and the bridge lib; the shared chrome families, panels, `editor-panels.tsx` and uploads.
  - `document-editor` (files: `document-editor.tsx` first, then `document-viewer.tsx`), categories
    `['editor', 'document-editor']`; `email-editor` and `sms-editor`, `['editor', 'message-editor']`. `roles.ts`
    gains `document-editor` and `message-editor`. No native item `editor-layout`.
  - Dependencies: `react-dom`, `expo-image-picker`, `expo-document-picker`, `expo-file-system`, and the
    closure's packages.

- [ ] **Step 1: Write the failing specs:**
  - In `web-twins.spec.ts`, move `document-editor`, `email-editor` and `sms-editor` out of
    `NOT_PORTED`/`PENDING`. The existing `ports every web item` and `writes the zui slots its web twin writes`
    then fail until the items exist. `UNDRAWN_SLOTS` is read off the first file of each twin: list what
    `document-editor.tsx`, `email-editor.tsx` and `sms-editor.tsx` write and the native chrome does not draw,
    with the reason "drawn inside the content by the web item it runs". `editor-layout` and `editor-section`
    carry one category only and the twin rule wants two, so they move from `PENDING` to `NOT_PORTED` with the
    reason, and `PENDING` ends empty. The other `editor-*` entries keep `NOT_PORTED`. The web item is
    `multi-file-code-editor`, not `code-editor`.
  - New `src/build/editor-items.spec.ts`:
    - `every package the closure imports is a dependency of editor-content`, read off `webClosure`;
    - `no editor item writes a file the native ui items write`: no `files[].target` collides with another
      item's.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement**, then run
      `pnpm nx run @zeroxsolutions/native-ui:build-registry`, which runs `shadcn registry validate` per engine and
      style. **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Install check.** editor-core `^0.2.0` is published only after approval and the workspace holds
      0.1.1, so pack `editor-core`, `icons` and `fluent-emoji` and point the scratch app's overrides at the
      tarballs. In `expo-template-blank-typescript@56` apps outside the repo, one per engine, run `shadcn add` of
      `email-editor` from `dist/r/styles/nativewind-vega` and `uniwind-vega`, answering no to every overwrite.
      Confirm that no existing file is offered for overwrite but `content-features.ts` on a later add (the docs
      page says answer no), then `tsc --noEmit`, `expo export` for ios, android and web. An SDK 58 app is reported
      only.
- [ ] **Step 6: Commit** `feat(native-ui): publish the native editors in both engines`.

## Phase G: docs, demos, e2e and visual coverage

G1, then G2, then G3, then G4.

### Task G1: Docs pages and demos

**Files:**

- Create: `packages/native-ui-docs-web/content/native/components/{document-editor,email-editor,sms-editor}.mdx`
- Create: `packages/ui/registry/bases/base-ui/examples/<name>.content.ts` for `document-editor-demo`,
  `email-editor-demo`, `sms-editor-demo` and `editor-layout-document-demo`, each listed in its demo's `files`
  (`zui-slots`, `registry.spec` and the examples index read that folder); a demo `.tsx` holds functions and JSX
  and would pull the web editor into native
- Modify: `content/native/components/meta.json` (grouped by role); the native demos `document-editor-demo.tsx`,
  `email-editor-demo.tsx` and `sms-editor-demo.tsx` (each imports its content file); `native-item-summaries.ts`

**Interfaces:**

- Consumes: the `<NativePreview name="<item>-demo" />` and `<InstallCommand name="<item>" />` sections, as sibling
  pages write them (Usage, API reference, Differences from upstream).

- [ ] **Step 1: Swap the native demos' content** for the web demos' exports. The demos' own e2e specs are the
      check that they still open: run `document-editor`, `editor-layout`, `email-editor` and `sms-editor`.
- [ ] **Step 2: Write** the pages. Each documents `upload`'s native file, `features` by name,
      `content-features.ts` (and answering no when a later add offers to overwrite it), the families' parts and
      placing the toolbar in a screen header, the phone, portrait-tablet and landscape-tablet layouts, and the echo
      rule for email and SMS. The editor-layout e2e exists (C3) but has no native demo: it uses
      `document-editor-demo`; say so.
- [ ] **Step 3: Run** `native-published-items.spec.ts`, `native-search-text.spec.ts`,
      `remark-native-demo-source.spec.ts`, `apps/registry-native-ui-docs-zone/src/lib/native-source.spec.ts`,
      `registry-native-ui-docs-zone:build` and the four e2e specs. Expected: PASS.
- [ ] **Step 4: Commit** `docs(native-ui): document the native editors`.

### Task G2: e2e over both preview exports

**Files:**

- Modify: `apps/native-preview-e2e/playwright.config.mts` (six projects, engine x browser, each with
  `metadata: { engine }`; the base URL unchanged, since `serve-static` of either app serves the one `public` folder
  with both exports), `apps/native-preview-e2e/package.json` (`implicitDependencies` and `dependsOn` on
  `native-preview-uniwind:export`), `src/test/preview.ts` (`openDemo` picks `/native-preview/` or
  `/native-preview-uniwind/` from `test.info().project.metadata`)

**Interfaces:**

- Produces: `openDemo(page: Page, demo: string): Promise<void>`, unchanged, so no spec file changes. It opens the
  engine's export for the running project.

- [ ] **Step 1: Run** the editor specs (`document-editor`, `editor-layout`, `email-editor`, `sms-editor`) in a
      Uniwind project. Expected: FAIL, because `openDemo` opens NativeWind's export.
- [ ] **Step 2: Wire the server and the projects.** **Step 3: Run** them with the cache skipped. Expected: PASS
      on both engines in chromium, firefox and webkit, with the CDP touch cases on chromium only. All existing
      spec files run on Uniwind too, so the e2e doubles in time (CI's limit is 60 minutes).
- [ ] **Step 4: Commit** `test(native-preview): run the editor e2e on both engines`.

### Task G3: The native visual suite

**Files:**

- Create: `apps/native-preview-e2e/playwright.visual.config.mts`, `src/visual/editors.visual.ts`, and
  `apps/native-preview-e2e/visual-baselines/`
- Modify: `apps/native-preview-e2e/package.json` (a `test-visual` target: outputs
  `{workspaceRoot}/test-output/visual/native-preview-e2e`, the folder CI uploads; inputs with `CI` and
  `playwright`; `dependsOn` both exports), `.gitattributes`
  (`apps/native-preview-e2e/visual-baselines/**/*.png filter=lfs diff=lfs merge=lfs -text`)

**Interfaces:**

- Consumes: G1's demos and G2's projects for both engines.
- Produces: about 300 pictures. Four screens take the full matrix (both engines x 8 styles x light and dark x 375
  and 1024 wide, 64 each, 256 in all): the three editors at rest and one screen with a panel open. About eleven
  other screens (each other panel, an upload in flight, the email preview) take Vega and Lyra, light and dark,
  NativeWind at 375 (4 each, about 44). Playwright `toHaveScreenshot` with a fixed clock,
  `reducedMotion: 'reduce'`, `deviceScaleFactor: 1`, `threshold: 0`, `includeAA: true` and 0 differing pixels.
  External hosts are answered with the stand-in image and font of `vitest.visual.config.mts`. References are named
  `*-linux.png` as `packages/ui`'s are, others git-ignored; CI's `visual` job passes `--shard=n/4`, which
  Playwright takes. Each shard runs Metro twice unless the exports' cached `outputs` hit.

- [ ] **Step 1: Run** `CI=true pnpm nx run @zeroxsolutions/native-preview-e2e:test-visual` on the Mac. Expected:
      FAIL, with no references; the `-darwin` captures it writes are looked at one by one.
- [ ] **Step 2: Push** once the owner says so (nothing is pushed before), and take the Linux references from CI's
      `visual` job, as `packages/ui`'s are taken
      (`adopt-visual`, generalised to this app, or the app's own); look at every one and commit them through LFS.
      No Docker runs on the owner's Mac, and `tools/test-visual-linux.sh` and `test-visual-in-container.sh` have
      `packages/ui` written in.
- [ ] **Step 3: Run** again on the Mac. Expected: PASS. Then change one slot in `style-lyra.css` locally
      (`build-registry` and an export are needed for it to show) and check that the lyra captures go red, and
      switch the theme in a capture and check that the dark captures go red, before reverting both.
- [ ] **Step 4: Commit** `test(native-preview): capture the native editors' look`.

### Task G4: The docs site shows the demos

**Files:**

- Modify: `apps/registry-native-ui-docs-zone-e2e/src/native-component-demos.spec.ts`

- [ ] **Step 1: Write the case** `each editor page's demo holds an editable content named by its label`, for each
      of the three pages at `/native/components/nativewind/<item>`, reached with `inside(page, '<Item> demo')`.
- [ ] **Step 2: Run** it against the pages built by `wrangler:build` with both exports. Expected: PASS, because
      G1's pages exist.
      Then rename one demo's label locally, run, see that page's case FAIL, and revert.
- [ ] **Step 3: Commit** `test(native-docs): reach the editors' demos on their pages`.

## Phase H: touch

### Task H1: Long-press drag of a block

In this release, after E1 (owner, 2026-12-01). The grip is an HTML5 `draggable` moved by `dragstart`, and touch
fires none in iOS WebKit or Android WebView by default, so a long-press drag is new pointer code in the web editor.

**Files:**

- Create: `packages/ui/registry/bases/base-ui/editor/native/touch-drag.ts` and its browser spec
- Modify: `document/react/document-editor.tsx` (the grip reachable by touch: today it follows `mousemove`),
  `apps/native-preview-e2e/src/document-editor.spec.ts`

- [ ] **Step 1: Write the failing specs:**
  - Browser: `a long press on the grip starts a move that a release lands`, by touch input.
  - e2e, chromium only: `a long-press on the grip moves the block`. Drive touch through a CDP session
    (`Input.dispatchTouchEvent`), hold until the content shows the move in progress (a locator wait), move below
    the next block and release; the textbox's paragraphs then read in the new order.
  - e2e: `a vertical swipe on the content still scrolls`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): move a block by a long press on its grip`.

## Open risks

- **CSS in a DOM component under NativeWind's Metro.** `withNativeWind` processes CSS, and Task F1's export check
  shows whether `content.css` passes through it untouched. If it does not, `metro.config.js` excludes
  `components/editor/web/**` from NativeWind's input.
- **A local preview from `file://` inside `@expo/dom-webview`.** The content may not load a cache uri from its
  origin. `@expo/dom-webview` 56 on iOS loads with `allowingReadAccessTo: "/"`, so a release build may read it; a
  development server page is `http:` and may not. If it fails, the preview crosses as a downscaled data address
  held in the upload store only, and never in the document.
- **Base64 over the bridge for a pasted image.** A large paste is slow, so `maxBytes` is checked before
  encoding. Without a host cap, the cost is the time to cross, measured on a device (the spec's list).
- **The host's Tailwind scanning `components/editor/web/`.** Uniwind's Tailwind 4 may generate unused utilities
  for the web sources, and NativeWind's Tailwind 3 may warn on v4 syntax. Task F2's install check shows which.
  The fix is a `@source not` or a `content` exclusion that the docs page tells the host to add.
- **Keyboard tracking inside a WebView on Android.** `useAnimatedKeyboard` can report height late when the
  WebView holds focus, and no suite runs a device. If it does, `react-native-keyboard-controller` 1.21.6 (in SDK
  56's `bundledNativeModules.json`; Expo Go 56 lists ^1.21.6) is the fallback.
