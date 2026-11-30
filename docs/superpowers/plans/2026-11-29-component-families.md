# Component Families Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every component the repo ships, web and native, becomes a family a host can compose and place, named by
the house rules, and the docs site's generic parts ship as registry items the site is composed from.

**Architecture:** A guard spec per renderer first, holding today's offenders in an open list that each task
empties for the files it owns; then the editor families, the registry components (web and native twin in one
task), the docs blocks, the site recomposed from them, the demos, and the references. A root owns state and
context, draws its element, and draws today's arrangement when given no children.

**Tech Stack:** React 19, Base UI, Tailwind 4, cva, Vitest 4 (browser mode), jest-expo, React Native 0.88,
NativeWind and Uniwind, the shadcn registry build in `packages/ui` and `packages/native-ui`.

**Spec:** `docs/superpowers/specs/2026-11-29-component-families-design.md`

## Global Constraints

- Before writing or reviewing any component, open and follow
  `gundam:writing-a-component` (with `references/react.md`, `cva.md`, `tailwind.md`, `shadcn.md`) and
  `gundam:naming-a-declaration`; before any spec, `gundam:writing-component-tests` or `gundam:writing-unit-tests`;
  before a comment, `gundam:writing-comments`. A line of this plan that disagrees with a skill loses; name it in the
  report.
- One file is one family: named for its root in kebab case, every component in it named `<Root>` or
  `<Root><Slot>`, plain `function` declarations, one `export { ... }` (plus at most one `export type { ... }`) at the
  foot. A component that becomes its own subject takes its own file.
- A root draws its own element with `data-slot="<root-kebab>"` and wraps its children; each web part carries
  `data-slot="<root-kebab>-<part-kebab>"`. A root given no children draws today's arrangement unchanged.
- State between parts travels through the root's context and `data-*` attributes, never props a caller must thread.
- Content a reader sees arrives as children or parts. Data the app already holds (a page tree, a heading list, an
  email's rendered subject) may arrive as a prop that a childless root maps into its parts. `aria-label`, an
  input's `placeholder` and a `messages` object stay props.
- No recipe or root carries placement: no `fixed`, `sticky`, inset, outer margin or `flex-1`. No class string in a
  module constant. No `className` passed to a `ui/` component that restates its recipe. No arbitrary value where the
  scale has a step.
- Every field has a `<label>`; every `nav`, `search`, `aside`, toolbar and group has a name; `role="toolbar"`,
  `menu`, `listbox` come with their arrow-key handling.
- With `chrome: 'host'` (Task A1 of the native plan), a web chrome part renders nothing wherever it is placed.
- Native is the web split 1:1: same file name, root and parts, changed in the same task as the web twin. Native parts
  carry no `data-slot`. Native items import nothing from `packages/ui` and no DOM element.
- Out of scope, never edited: `packages/ui/registry/bases/base-ui/ui/`, `packages/native-ui/src/registry/ui/`,
  `registry/icons/lucide/`.
- Names and paths change outright, with no alias: nothing is installed from the registry yet.
- Tests: real input (`userEvent`, Playwright input), condition waits, no assertion on a class, a computed style or a
  measured rect; appearance is the visual suite's. Each new case is run red before its code. `data-slot` is the
  test id attribute.
- Checks through nx with pnpm 10.33 from mise (`export PATH=$HOME/.local/share/mise/shims:$PATH`):
  `pnpm nx run @zeroxsolutions/ui:test -- <path>`, `pnpm nx run @zeroxsolutions/native-ui:test -- <path>`,
  `pnpm nx run-many -t lint typecheck -p <projects>`. No local visual run except where a task says so; Task 12 runs
  the Linux suite.
- Commits: header at most 72 characters, a `Why:` body, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Never stage `apps/*/next-env.d.ts` or `apps/native-preview-uniwind/uniwind-types.d.ts`. No `git stash`.

## Review Focus

1. A host that wraps `EmailEditorToolbar` in its own sticky header and scrolls a long email: the toolbar stays
   usable and acts on the editor. Task 4 pins it.
2. A part rendered outside its root: it throws a named error (`<Part> must be inside <Root>`), never a silent
   blank. Task 2 pins it for the shared context helper; each family's spec covers one part.
3. `chrome: 'host'` with a host composing web parts: no web toolbar, menu or tabs appear. Tasks 3-5 pin it.
4. A childless root after the split: the arrangement is today's, which the unchanged visual references prove in
   Task 12; a reference that changes there is a defect unless the audit named it.
5. Keyboard: the editor toolbars, `BubbleMenu` and `FloatingToolbar` move by arrow keys and keep one tab stop.
   Tasks 2 and 8 pin it.

---

### Task 1: The guard specs, and the example that holds a slot

**Files:**

- Create: `packages/ui/src/build/component-families.ts`, `packages/ui/src/build/component-families.spec.ts`
- Create: `packages/native-ui/src/build/component-families.ts`, `packages/native-ui/src/build/component-families.spec.ts`.
  Each package keeps its own build checks, as `style-overrides.spec.ts` does in both; native's checker has no
  `no-data-slot` rule.
- Modify: `packages/ui/registry/bases/base-ui/examples/editor-layout-demo.tsx` (the `cn-editor-block` token)

**Interfaces:**

- Produces: `familyFindings(files: string[]): Finding[]` with
  `type Finding = { rule: 'name-off-root' | 'inline-export' | 'arrow-component' | 'no-data-slot' | 'class-const' | 'export-blocks'; file: string; name: string }`,
  and in each spec an `OPEN: readonly string[]` list of `"<rule> <path> <name>"` entries, today's offenders. Every
  later task deletes the entries for the files it touches; the spec fails on a finding not in `OPEN` and on an
  `OPEN` entry that no longer occurs.

- [ ] **Step 1:** Write `component-families.spec.ts` cases: `it('finds no component off the house rules beyond the open list')`
      and `it('keeps no open entry that no longer occurs')`, over `registry/bases/base-ui/{components,editor,examples,hooks}`
      and `src/site` (web), `src/registry/{components,lib}`, `src/examples`, `src/preview` (native), skipping
      `*.spec.tsx`, `ui/` and `icons/`. `no-data-slot` applies to web non-example files only. The scan's rules and
      skips are those of `.superpowers/sdd/2026-11-28-native-editors/component-audit/audit.cjs`, with one change:
      `export-blocks` counts value export blocks only. Next.js route files (`layout.tsx`, `not-found.tsx`, `page.tsx`)
      are not scanned.
- [ ] **Step 2:** Run both specs with an empty `OPEN`; expected FAIL listing today's offenders. Paste that list into
      `OPEN`, sorted; run again; expected PASS.
- [ ] **Step 3:** Replace the layout demo block's `cn-editor-block` with the registry part that draws a block's
      frame in the style's radius (`BlockLayoutFrame` from `editor/document/blocks/block-layout-frame.tsx` if it fits
      an atom node view; else a `Card`), and rename `PanelView` to `EditorLayoutDemoPanel`. Run
      `src/build/zui-slots.spec.ts`; expected PASS.
- [ ] **Step 4:** Commit `test(ui): guard the component families`.

### Task 2: Shared editor parts: EditorToolbar, EditorMenu, BlockToolbar

**Files:**

- Modify: `editor/document/ui/editor-toolbar.tsx`; delete `editor/document/ui/editor-toolbar-combobox-trigger.tsx`
  (folded in as `EditorToolbarTrigger`)
- Create: `editor/document/ui/editor-menu.tsx`; modify `slash-menu.tsx`, `editor/composer/triggers/trigger-menu.tsx`,
  `editor/document/features/presets/presets-panel.tsx` to draw their rows with it
- Modify: `editor/document/layout/block-toolbar.tsx`; delete `align-control.tsx`, `width-toggle.tsx` (folded in)
- Modify: `editor/document/ui/bubble-menu.tsx`, `chrome-icon.tsx` (`ChromeControl` to its own file
  `chrome-control.tsx`), `editor/shared/editor-context.ts` (new, see Interfaces)
- Modify: every importer; `packages/ui/registry.json` file lists
- Test: the moved specs beside each file, plus `editor-toolbar.browser.spec.tsx`, `editor-menu.browser.spec.tsx`

(All `editor/...` paths are under `packages/ui/registry/bases/base-ui/`.)

**Interfaces:**

- Produces: `createFamilyContext<T>(root: string): [Provider: (p: { value: T; children: ReactNode }) => ReactNode, useFamily: (part: string) => T]`
  in `editor/shared/family-context.ts`; `useFamily` throws `` `${part} must be inside ${root}` `` outside the root.
  Every later family uses it.
- Produces: `EditorToolbar`, `EditorToolbarItem`, `EditorToolbarGroup`, `EditorToolbarSeparator`,
  `EditorToolbarTrigger`; `EditorMenu`, `EditorMenuList`, `EditorMenuItem`, `EditorMenuEmpty`; `BlockToolbar`,
  `BlockToolbarAlign`, `BlockToolbarWidth`.

- [ ] **Step 1:** Write failing cases: `EditorToolbar` has an accessible name from `messages`/`aria-label` and moves
      focus between items by ArrowRight/ArrowLeft/Home/End with one tab stop; `BubbleMenu` the same; a part outside its
      root throws `EditorToolbarItem must be inside EditorToolbar`; `EditorMenu` exposes `listbox`/`option` roles and
      ArrowDown moves `aria-activedescendant` (slash, trigger and presets rows all through it).
- [ ] **Step 2:** Run them; expected FAIL.
- [ ] **Step 3:** Implement; move `AlignControl`/`WidthToggle` bodies into `BlockToolbarAlign`/`BlockToolbarWidth`;
      give every part its `data-slot`; one export block per file; delete these files' `OPEN` entries.
- [ ] **Step 4:** Run the moved and new specs and both guard specs; expected PASS. Lint and typecheck `@zeroxsolutions/ui`.
- [ ] **Step 5:** Commit `refactor(ui): compose the editor toolbars and menus as families`.

### Task 3: DocumentEditor and DocumentViewer

**Files:**

- Rename: `editor/document/react/editor.tsx` to `document-editor.tsx`, `viewer.tsx` to `document-viewer.tsx`; fold
  `viewer-live.tsx` into `DocumentEditor editable={false}`'s path or `DocumentViewer`'s live mode (builder's choice,
  one root per file); `editor-block-menu.tsx` becomes `DocumentEditorBlockMenu` in `document-editor.tsx` or its own
  `document-editor-block-menu.tsx` if it grows past its root's subject
- Modify: `editor/document/react/index.ts`, every importer (demos, email and SMS editors, `editor/native/`), the
  `BLOCK_HANDLES` constant into the recipe, the document root class string written once
- Modify: `packages/ui/registry.json` (`document-editor` item files), `packages/editor-docs-web/content/**` pages
  naming `Editor`/`Viewer`
- Test: moved specs; new `document-editor.browser.spec.tsx` cases

**Interfaces:**

- Consumes: Task 2's parts and `createFamilyContext`.
- Produces: `DocumentEditor` (props: today's `EditorProps` renamed `DocumentEditorProps`, plus `children?: ReactNode`),
  `DocumentEditorContent`, `DocumentEditorToolbar`, `DocumentEditorBubbleMenu`, `DocumentEditorSlashMenu`,
  `DocumentEditorBlockMenu`; `DocumentViewer` (`DocumentViewerProps`). `DocumentEditorToolbar` takes
  `EditorToolbar`'s props minus `editor`.

- [ ] **Step 1:** Failing cases: a host composes `<DocumentEditor><header><DocumentEditorToolbar/></header><DocumentEditorContent/></DocumentEditor>`
      and Bold from the toolbar bolds the typed selection; with `chrome="host"` the same composition shows no toolbar;
      a childless `DocumentEditor` shows its content and block menu as before.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement and update every importer and doc page; delete `OPEN` entries for these files.
- [ ] **Step 4:** Run the editor's specs (`registry/bases/base-ui/editor`) and the guards; expected PASS. Lint, typecheck
      `@zeroxsolutions/ui`, `@zeroxsolutions/editor-docs-web`, `registry-editor-docs-zone`.
- [ ] **Step 5:** Commit `refactor(ui)!: compose the Document Editor as a family` with a `BREAKING CHANGE:` footer
      naming the renames.

### Task 4: EmailEditor and EmailPreview

**Files:**

- Modify: `editor/profiles/email/email-editor.tsx`, `email-preview.tsx`, `email-link-popover.tsx`,
  `email-block-feature.tsx`, `email-block-items.tsx`, `nodes/button.tsx` (`EmailButtonLabelField` to
  `nodes/email-button-label-field.tsx` or renamed for its root), `nodes/html.tsx`, `nodes/unknown.tsx` (files renamed for
  their roots: `email-html-view.tsx`, `email-unknown-view.tsx`), `editor/profiles/problem-marker.tsx` (its slot no longer
  given by the caller)
- Modify: `examples/email-editor-demo.tsx` (its `css` class constant), new `examples/email-editor-sticky-toolbar-demo.tsx`,
  `packages/ui/registry.json`, the email editor's docs page
- Test: `email-editor.browser.spec.tsx` new cases

**Interfaces:**

- Produces: `EmailEditor` (today's props plus `children?`), `EmailEditorToolbar`, `EmailEditorTabs`,
  `EmailEditorContent`, `EmailEditorPreview`, `EmailEditorFooter`; `EmailPreview` with `EmailPreviewHeader`,
  `EmailPreviewSubject`, `EmailPreviewSender`, `EmailPreviewPreheader`, `EmailPreviewFrame` (subject, sender and
  preheader stay data props on `EmailPreview`, mapped when childless).
- The `px-12` grip gutter becomes one utility in `editor/styles.css` used by every footer.

- [ ] **Step 1:** Failing cases: `it('acts on the editor from a toolbar the host placed in its sticky header')` composes
      the sticky header around `EmailEditorToolbar`, types, scrolls the page past the content's top, presses Bold
      and the `{}` variable menu, and expects the bold text and the inserted variable; `it('draws no toolbar or tabs a host
  placed, in host chrome')`; `it('switches to the preview from tabs placed apart from the content')`.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement; the demo shows the sticky header; delete `OPEN` entries.
- [ ] **Step 4:** Run `editor/profiles` specs and the guards; expected PASS. Lint and typecheck.
- [ ] **Step 5:** Commit `refactor(ui)!: compose the email editor as a family`.

### Task 5: SmsEditor

**Files:** `editor/profiles/sms/sms-editor.tsx`, `sms-meter.tsx` (becomes `SmsEditorMeter` in the family file),
`registry.json`, the SMS docs page, `sms-editor.browser.spec.tsx`.

**Interfaces:** Produces `SmsEditor`, `SmsEditorToolbar`, `SmsEditorContent`, `SmsEditorFooter`, `SmsEditorMeter`.

- [ ] **Step 1:** Failing cases: a host-placed `SmsEditorToolbar` inserts a variable; a host-placed `SmsEditorMeter`
      counts typed characters; host chrome draws no toolbar.
- [ ] **Step 2:** Run; FAIL. **Step 3:** Implement; delete `OPEN` entries. **Step 4:** Run; PASS.
- [ ] **Step 5:** Commit `refactor(ui)!: compose the SMS editor as a family`.

### Task 6: MathEditor, MathViewer, MermaidEditor, MermaidViewer, DiagramCanvas

**Files:**

- Rename: `editor/math/react/editor.tsx` to `math-editor.tsx` (absorbing `palette.tsx`, `toolbar.tsx` and the editing
  half of `preview.tsx` as parts), `viewer.tsx` to `math-viewer.tsx`; `FormulaRender` becomes a private part of
  `MathViewer` or its own `math-render.tsx`
- Rename: `editor/mermaid/react/editor.tsx` to `mermaid-editor.tsx` (absorbing `toolbar.tsx`), `viewer.tsx` to
  `mermaid-viewer.tsx`, `preview.tsx` to `diagram-canvas.tsx` (`DiagramCanvas`, private `DiagramCanvasZoomButton`)
- Modify: `editor/math/react/index.ts`, `editor/document/features/math/math.tsx` (`MATH_BLOCK_WRAPPER` into its
  recipe), `editor/document/features/mermaid/mermaid.tsx`, demos, `registry.json`, docs pages
- Test: moved specs; new cases

**Interfaces:** Produces `MathEditor` (`toolbar?: boolean` removed; composition replaces it), `MathEditorToolbar`,
`MathEditorPalette`, `MathEditorSource`, `MathEditorPreview`, `MathViewer`; `MermaidEditor`, `MermaidEditorToolbar`,
`MermaidEditorSource`, `MermaidEditorPreview`, `MermaidViewer`, `DiagramCanvas`.

- [ ] **Step 1:** Failing cases: a host-placed `MathEditorToolbar` inserts a fraction into the source; a childless
      `MathEditor` shows toolbar, source and preview; the same two for Mermaid; `DiagramCanvas` zooms by its buttons
      and by keyboard.
- [ ] **Step 2:** Run; FAIL. **Step 3:** Implement; delete `OPEN` entries. **Step 4:** Run; PASS; lint, typecheck.
- [ ] **Step 5:** Commit `refactor(ui)!: compose the math and Mermaid editors as families`.

### Task 7: ChatInput, ChatMessageContent, EditorPresetsPanel, CodeEditor, and the rest of the editor tree

**Files:** `editor/composer/chat-input.tsx`, `chat-message-view.tsx` to `chat-message-content.tsx`,
`editor/document/features/presets/presets-panel.tsx` to `editor-presets-panel.tsx`, `editor/code/code-editor.tsx`
(`CodeEditorEmpty`), `editor/code/file-content-router.tsx` (no class deleting `CodeMirrorPane`'s border: a pane
variant instead), `editor/shared/code-mirror/code-mirror-pane.tsx` (a label tied to its field), the `RectPopover`
built on `PopoverContent`, and every remaining `OPEN` entry under `registry/bases/base-ui/editor/` (feature views
renamed for their roots, `data-slot` on every part, one export block).

**Interfaces:** Produces `ChatInput`, `ChatInputContent`, `ChatInputActions`, `ChatInputSend`; `ChatMessageContent`;
`EditorPresetsPanel`, `EditorPresetsPanelHeader`, `EditorPresetsPanelSearch`, `EditorPresetsPanelList`,
`EditorPresetsPanelItem`; `CodeEditor`, `CodeEditorContent`, `CodeEditorEmpty`.

- [ ] **Step 1:** Failing cases: a host-placed `ChatInputSend` sends the typed message; `EditorPresetsPanelSearch`
      filters by typed text; the code pane's field is found by its label.
- [ ] **Step 2:** Run; FAIL. **Step 3:** Implement; the guard's `OPEN` holds no `editor/` entry. **Step 4:** Run the
      whole `editor` folder's specs and the guards; PASS.
- [ ] **Step 5:** Commit `refactor(ui)!: finish the editor families`.

### Task 8: Registry components, web and native twins

**Files (web under `packages/ui/registry/bases/base-ui/components/`, native under
`packages/native-ui/src/registry/components/`, same names):**

- `feedback/unsaved-changes-toolbar.tsx`, `navigation/tab-bar.tsx`: `side`, `UnsavedChangesToolbarSide`, `TabBarSide`
  and every placement class removed (native: the placement wrapper and its `testID`); `TabBar` parts style from
  `data-*`; shadows on the scale
- `data-entry/ai-provider-picker.tsx`: composes `AiProviderCard` children; `entries`,
  `AI_PROVIDER_PICKER_SAMPLE_ENTRIES`, `AiProviderPickerEntry` removed, the sample data into its demos
- `data-entry/emoji-picker.tsx`: `EmojiPickerFrequent`; a `<label>` for its search (web)
- `layout/floating-toolbar.tsx`: arrow keys; `data-entry/resize-handle.tsx`: a name
- `data-display/data-table-column-header.tsx`, `layout/reasoning-collapsible.tsx`, `layout/model-list.tsx`: overrides
  removed
- Moves: `reasoning-collapsible` to `feedback/`, `chat-suggestion-item` and `collapsible-card` to `general/`
- Native only: `lib/brand-mark.tsx` split into `brand-mark.tsx` and `ai-provider-icon.tsx`; the class tables
  `ATTACHED_EDGE`, `FLOATING_EDGE`, `STATUS_TONE_CLASSES`, `HEIGHT_CLASSES`, `SURFACE_CLASSES`, `HEADINGS`,
  `ALIGNMENT_CLASSES`, `ROOT_TEXT` into cva recipes; `GridCanvas`, `MeteorStreak`, `Checkerboard` to functions named
  for their roots
- Both `registry.json` files, demos, both docs sites' pages, and every remaining `OPEN` entry under `components/`
  and native `lib/`

**Interfaces:** Produces the families above; no new root.

- [ ] **Step 1:** Failing cases, each in the web and the native spec: a host places `UnsavedChangesToolbar` inside its
      own header and Save saves; `TabBar` marks the pressed item current; `AiProviderPicker` picks a provider from
      composed cards; `EmojiPicker`'s search is found by its label (web); `FloatingToolbar` moves focus by arrow keys;
      `ResizeHandle` is found by its name.
- [ ] **Step 2:** Run; FAIL. **Step 3:** Implement; the guards' `OPEN` holds no `components/` or native `lib/` entry.
- [ ] **Step 4:** Run both packages' specs for these files and the guards; PASS; lint, typecheck both.
- [ ] **Step 5:** Commit per family pair, each `refactor(ui,native-ui)!: ...`.

### Task 9: HostProvider and the docs blocks

**Files:**

- Move: `packages/ui/src/host/host-provider.tsx` to `registry/bases/base-ui/lib/host-provider.tsx` as a
  `registry:lib` item `host-provider`; `@zeroxsolutions/ui/host` keeps resolving to it
- Create under `registry/bases/base-ui/components/` (kind by the root's body): `data-display/docs-article.tsx`,
  `navigation/docs-toc.tsx`, `navigation/docs-pager.tsx`, `navigation/docs-sidebar.tsx`,
  `navigation/docs-search.tsx`, `layout/docs-layout.tsx`, `layout/site-header.tsx`, `layout/site-footer.tsx`,
  `navigation/main-nav.tsx`, `navigation/mobile-nav.tsx`, `general/mode-switcher.tsx`, `navigation/link-tabs.tsx`,
  `data-display/component-preview.tsx`, `data-display/install-command.tsx`, each with a demo, a registry item
  depending on `host-provider`, a docs page in `packages/ui-docs-web/content/docs/components/base/`, and specs
- Slots: a class that differs between styles is a `cn-*` slot added to the eight `registry/styles/style-*.css`

**Interfaces:**

- Consumes: `useHost()` for links and the router.
- Produces (props are data shapes, content is children):
  `DocsArticle` + `…Header`, `…Title`, `…Description`, `…Actions` (holds the copy-page button), `…Body`, `…Footer`;
  `DocsToc` (`items: { title: string; url: string; depth: number }[]`, renders its own named `nav`) + `…Item`;
  `DocsPager` (`previous?`, `next?`: `{ name: string; url: string }`) + `…Previous`, `…Next`;
  `DocsSidebar` (`tree: DocsTreeNode[]`, `type DocsTreeNode = { name: string; url?: string; children?: DocsTreeNode[] }`)
  - `…Group`, `…Item`;
    `DocsSearch` (`onSearch(query: string): Promise<{ title: string; url: string; excerpt?: string }[]>`) + `…Trigger`,
    `…Content`, `…Results`;
    `DocsLayout` + `…Sidebar`, `…Main`, `…Aside`; `SiteHeader` + `…Brand`, `…Nav`, `…Actions`; `SiteFooter`;
    `MainNav` (`items: { name: string; url: string }[]`) + `…Item`; `MobileNav` + `…Trigger`, `…Content`, `…Item`;
    `ModeSwitcher`; `LinkTabs` (`variant: 'default' | 'line'`) + `…Item`; `ComponentPreview` + `…Stage`,
    `…Toolbar`, `…Code`; `InstallCommand` (`packages: string[]`, `command: 'add' | 'init'`).

- [ ] **Step 1:** Failing cases per block: `DocsSearch` calls `onSearch` with the typed query and opens a picked
      result through the host router; `DocsToc` is a `navigation` landmark named by its title; `DocsSidebar` marks the
      current page; `MobileNav` opens from its trigger and closes on navigation; `LinkTabs` marks the current link;
      `InstallCommand` switches package manager and copies the command; a childless `DocsArticle` given title and
      description children shows them as heading and lede.
- [ ] **Step 2:** Run; FAIL. **Step 3:** Implement from the current `src/site` and docs-package sources, without
      fumadocs types. **Step 4:** Run; PASS; `pnpm nx build-registry @zeroxsolutions/ui` succeeds.
- [ ] **Step 5:** Commit `feat(ui): ship the docs blocks as registry items`.

### Task 10: The sites composed from the blocks

**Files:** `packages/ui/src/site/**` (the moved files deleted; what stays: style picker, platform switch,
registry example, styled source, icon gallery, home grid and shader, logo, page style, example preview and frame,
source code card), `packages/ui-docs-web`, `packages/editor-docs-web`, `packages/native-ui-docs-web`,
`apps/registry-ui`, `apps/registry-editor-docs-zone`, `apps/registry-native-ui-docs-zone`.

- Each route composes the blocks and maps fumadocs' page tree, TOC and search client to the blocks' data shapes in
  the app, which owns the search fetch.
- What stays in `src/site` takes the audit's fixes: `StylePicker` rows as `DropdownMenuItem render`,
  `ExamplePreviewToolbar` parts exported, `IconGallery` + `…Search`, `…Status`, `…Install`, `SourceCodeCard` parts
  with their own slots, `DocsCodeCard` and `HomePageCode` replaced by `SourceCodeCard` parts, `SectionNotFound` with
  children, `ExampleView`'s placement moved to its route, `KEPT` entries in `style-overrides.spec.ts` for moved files
  updated or removed.
- The three docs packages' components take the same rules; `install-command`, `init-command`, the copy-page button
  and `native-docs-sidebar` are replaced by the blocks.

- [ ] **Step 1:** Update the e2e specs that name the moved slots or components; run the affected e2e projects
      (`registry-ui-e2e`, `registry-editor-docs-zone-e2e`, `registry-native-ui-docs-zone-e2e`) in Chromium only; expected
      PASS before any change and after it.
- [ ] **Step 2:** Recompose; the guards' `OPEN` holds no `src/site` entry. Lint, typecheck, build the three apps.
- [ ] **Step 3:** Commit `refactor(ui): compose the docs sites from the docs blocks`.

### Task 11: Demos, web and native

**Files:** every `OPEN` entry under `registry/bases/base-ui/examples/`, `packages/native-ui/src/examples/`,
`packages/native-ui/src/preview/`: helpers renamed `<Demo><Part>` (`SidebarDemoNavUser`, `ChartDemoArea`,
`CodeEditorDemoTree`, `NavigationMenuDemoListItem`, ...), one export block.

- [ ] **Step 1:** Rename; both guards' `OPEN` lists are now empty, and the `OPEN` constant is deleted with its
      "keeps no open entry" case folded into the main case.
- [ ] **Step 2:** Run both packages' full `test` targets; PASS. Lint, typecheck.
- [ ] **Step 3:** Commit `refactor(ui,native-ui): name the demos' parts for their demo`.

### Tasks 11d-11h: forms of one role

Spec: its "Forms of one role" section holds the whole name table; take every name from there. Evidence per item:
`.superpowers/sdd/2026-11-29-component-families/naming-audit.md`. Skill text, where the installed gundam is older:
`.superpowers/sdd/2026-11-29-component-families/skill-fd072379/`. In every one of them:

- A rename reaches the file, root, parts, `data-slot`, `cn-*` slots, context and hook names, `registry.json` item and
  `registryDependencies`, style sheets, demos and their names, docs pages and `meta.json`, URLs the site links, manual
  install lists, specs, e2e, and visual subjects (the Linux references themselves are Task 12's).
- The end check: `git grep -nE` for each old name in its Pascal, kebab and camel spellings over `packages` and `apps`
  prints nothing outside `CHANGELOG`s, the vendored folders, `registry/icons` and generated files. Put the command and
  its output in the report; each line left is named with its reason.
- A specs-only guard never loosens: `component-families.ts` and the slot guards keep their rules.

### Task 11d: Web forms renamed and split

**Files:** rows of the spec's table with native "no", in `packages/ui/registry/bases/base-ui/components`, their users
in `packages/ui/src/site`, `packages/ui-docs-web`, `packages/editor-docs-web`, `packages/native-ui-docs-web`, `apps/*`.
**Produces:** the names later tasks use; `SplitHeaderLabel({ children, ...span props })`; `TextPager`/`TextPagerPrevious`/
`TextPagerNext`, `IconPager`/`IconPagerPrevious`/`IconPagerNext`; the module both pagers import is
`use-pager.ts` in the hooks folder only if they share logic beyond the vendored primitives.

- [ ] **Step 1:** Rename family by family, one commit each (`refactor(ui): name the split header for its form`).
- [ ] **Step 2 (red first):** specs `text pager names the neighbour page in text` and `icon pager names it only to
      assistive tech`, each by role and name through real input; then split `DocsPager`, its `variant` prop gone.
- [ ] **Step 3 (red first):** move the giving-way label from `src/site` into `SplitHeaderLabel`. Spec in
      `split-header.browser.spec.tsx`: at 320 px, in a host with no site code, every action of the header can be
      clicked and the page does not scroll sideways; the brand keeps its accessible name. The site composes the part.
- [ ] **Step 4:** Parts renamed against a stutter or a word that guesses: `GroupedSidebarSection`, `DevicePreviewItem`.
- [ ] **Step 5:** The end check, gate R6, report.

### Task 11e: Forms with a native twin, renamed on both sides

**Files:** rows with native "yes", in `packages/ui` and `packages/native-ui` and both docs packages.

- [ ] **Step 1:** Rename each row on web and native in one commit per row.

- [ ] **Step 2 (red first):** `ModelListSkeleton` and `ModelListRemoveButton` leave the family: the skeleton and the
      button go to the demo that draws the row, on both sides; a spec composes `ScrollableList` with no model in it.
- [ ] **Step 3:** The end check, gate R6 plus the native tests of both engines, report.

### Task 11f: Slots for the header, footer, article and table of contents

**Files:** `split-header.tsx`, `centered-footer.tsx`, `article.tsx`, `marker-table-of-contents.tsx`, and the eight
`packages/ui/registry/styles/style-*.css`.

- [ ] **Step 1 (red first):** a build spec that fails when a slot one of these four families names is missing from any
      of the eight sheets (extend the existing slot guard if one covers it; say which).
- [ ] **Step 2:** Move each look class of naming-audit section 3 for these four into slots, today's value in all eight
      sheets. Structure, sticking, insets and the slide of the marker stay. Nothing drawn may change: capture the four
      families' subjects in one style light and dark before and after and compare the pixels (files in the task's
      sdd folder); a difference is a defect.
- [ ] **Step 3:** Gate R6, report.

### Task 11g: The other fixed looks, and TabBar

**Files:** every remaining row of naming-audit section 3 not marked acceptable or exempt, the eight sheets, and the
native twins of the rows that have one (native styles, same slot names where its build has sheets).

- [ ] **Step 1 (red first):** `TabBar` loses `surface` and `shape` on web and native: a type spec (`@ts-expect-error`)
      for both props, then slots `cn-tab-bar*` in the eight sheets. The default today (`surface`, `shape` as a childless
      caller gets them) is what every sheet draws; callers that passed another value are listed in the report.
- [ ] **Step 2:** The other rows, values unchanged, before/after captures as in 11f.
- [ ] **Step 3:** Gate R6, report.

### Task 11h: A role per item

**Files:** `packages/ui/registry.json`, native's registry source, `packages/ui-docs-web/src/lib/published-items.ts`,
`components-list.tsx`, both `meta.json` page lists, build specs of both packages.
**Produces:** `PublishedItem.role: string`; `ROLES: readonly string[]`, one list per registry, in `src/build/roles.ts`.

- [ ] **Step 1 (red first):** build spec `every component item carries a role from the list, second in categories`.
- [ ] **Step 2:** Fill every component item (editor features and hooks, libs, demos excluded; the spec names the rule).
      A role is one lower-case kebab word group, the same on every form: header, footer, nav, sidebar,
      table-of-contents, pager, theme-control, preview, toolbar, and so on from the items themselves.
- [ ] **Step 3 (red first):** the components list groups category, then role, forms of one role side by side; the
      docs sidebar lists keep siblings adjacent; same on native. Spec by headings and link order.
- [ ] **Step 4:** Gate R6, report.

### Task 12: References and the native plan

- [ ] **Step 1:** Run `pnpm nx test-visual-linux @zeroxsolutions/ui` (Docker). For each failing capture, open its
      `-diff-` image: a change the spec or the audit names is accepted; any other is a defect fixed in the task that
      caused it.
- [ ] **Step 2:** Run with `-c update`; delete references of renamed or removed subjects; commit
      `test(ui): redraw the references after the families`.
- [ ] **Step 3:** Amend `docs/superpowers/plans/2026-11-28-native-editors.md` and its spec: `Editor`/`EditorProps` to
      `DocumentEditor`/`DocumentEditorProps`, the native chrome built as the same families (`EmailEditorToolbar` above
      the keyboard by default, placeable in a screen header). Commit `docs(plan): carry the families into the native plan`.
