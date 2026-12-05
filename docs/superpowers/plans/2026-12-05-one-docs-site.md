# One Docs Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One docs site on `ui.zeroxsolutions.com`: every page keeps its web demo, a page whose item also ships
natively shows React | React Native tabs in Installation, Usage and API reference, and the native zone, its e2e
project and `packages/native-ui-docs-web` are deleted.

**Architecture:** The tab parts, the URL and storage choice behind them, and the native install and code source
move into `packages/ui/src/site`, so registry-ui and the editor zone both render them. The native `.mdx` content
moves into `packages/ui-docs-web` and `packages/editor-docs-web` page by page, watched by a spec that fails while a
native sentence has no home. registry-ui then serves the native registry JSON, the preview exports leave the zone,
the e2e cases move, and the zone and its package go last.

**Tech Stack:** Next.js on OpenNext Cloudflare workers, fumadocs-mdx, React 19, Base UI tabs, Vitest 4 (browser
mode), Playwright, nx, the shadcn registry builds in `packages/ui` and `packages/native-ui`, Expo SDK 56 web export.

**Spec:** `docs/superpowers/specs/2026-12-05-one-docs-site-design.md`

## Global Constraints

From the spec's Constraints, verbatim:

- **Worker size.** Cloudflare refuses a worker over 63.9 MiB uncompressed. Commit 59cb50c0 ("load compiled docs
  pages lazily in the worker") brought registry-ui's handler from 71.4 MB to 43.5 MB after PR #63 added 30 native
  pages and pushed it over. Local builds in this worktree on 2026-12-05 measure the handler at 29.7 MiB for
  registry-ui, 28.5 MiB for the native zone and 44.4 MiB for the editor zone. Moving the native content into
  registry-ui adds 68 pages and the React Native sections of 47 more, and the three native editor pages'
  content into the editor zone. Each zone's handler is measured after the move and stays under 56 MiB, which keeps
  one more wave of pages from failing the deploy.
- **Static asset count.** registry-ui's build uploads 6,808 files today, and the native registry JSON is 10,048
  files (two engines, eight styles, 627 items). Together they are about 16,900 files, under the 20,000 files
  Cloudflare allows a worker's static assets on the free plan. The registry grows with each item, so the build
  checks the count, in the way `tools/check-asset-sizes.sh` checks each file's size, and fails at 19,000.
- **Per-asset size.** No asset over 20 MiB, which `tools/check-asset-sizes.sh` already enforces. The native JSON
  files are each well under it.
- **SDK 56.** Native stays on Expo 56 and React Native 0.85.3, as `@nx/expo` names them. Nothing in this change
  bumps them.
- **House rules.** New site components are families with `<Root><Slot>` parts and native parity is 1:1, as for any
  component. A tab state in the URL takes the label's word as its key and the stable code as its value. CI names
  no project by hand; an e2e project takes an `e2e-job:` tag. A project removed is removed from the nx graph,
  `tsconfig.json`'s references, `pnpm-lock.yaml` and `AGENTS.md` in the same change.
- **One production deploy.** The cutover is deployed once, at the end of the batch, when the owner asks.

The owner's rules for this execution:

- **Execution.** Subagent-driven, code first. Per task: code plus that task's own specs, each new case run red on its
  behaviour line and then green, running only the touched spec files; then `typecheck` and `lint` of the touched
  projects; then a commit. No per-task full gate, review or push.
- **Batches.** The tasks run in five batches (shared parts; content moves; search and registry assets; CI, nx and
  the review server; the deletion), each closed below by a `BATCH ... ENDS` block. After each batch, one
  combined review of that batch's commits and one fix round, committed; then the next batch. After the last batch:
  the full gate, a push to PR #153 and CI, then a whole-branch review.
- **Commands.** Every pnpm or nx command goes through the wrapper. In this plan, `run "<cmd>"` means
  `bash /Users/tus/ZeroXSolutions/ui/.claude/worktrees/email-editor-parity/.superpowers/sdd/2026-11-29-component-families/run.sh "<cmd>"`.
  Never `pgrep`, `pkill` or `killall`; a server is stopped by the harness's own stop.
- **No visual suites.** There are no screenshot or visual suites and none is added. The owner reviews appearance by
  hand on the review server, `run "pnpm nx run @zeroxsolutions/registry-ui:review:serve --parallel=1"` at
  http://localhost:8780/__review, which must keep working after every batch.
- **Components.** Open gundam `writing-a-component` before a component, `writing-component-tests` or
  `writing-unit-tests` before a spec, `writing-e2e-tests` before an e2e case, `writing-comments` before a comment.
  Families are `<Root><Slot>`, every web part carries `data-slot`, and no style-decided utility is passed to a
  `ui/` component by `className`.
- **Staging.** Stage by named path. Never stage `apps/native-preview-uniwind/uniwind-types.d.ts` or
  `apps/registry-editor-docs-zone/next-env.d.ts`. No bare `git stash`.
- **No redirects** for `/native` or `/docs/native`, by the owner's ruling.
- **Nothing ships from the plan.** No production deploy, no `wrangler delete`, no publish, no EAS update. The
  cutover is the owner's step after approval; the plan ends at a green CI on the branch and a working review server.
- **Commits.** Header at most 72 characters, a `Why:` body, the message written to a file and passed with `-F`,
  ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

Decisions this plan takes where the spec leaves the builder a choice:

- **Engine tabs nest** inside the React Native tab, on component, editor and docs pages alike.
- **The 68 native-only pages** sit in the components list and sidebar as two groups of their own after the web
  groups: `Primitives` (the 65 upstream ports, A to Z) and `React Native foundations` (`theme`, `text`, `icon`).
- **The asset-count check** is a second script, `tools/check-asset-count.sh`, beside `check-asset-sizes.sh`.
- **The native demo's code card** sits first in the React Native tab of Usage, as `<NativeDemoSource>`.
- **Usage and API reference of the 65 ports** hold the React Native tab alone; their Installation holds both, the
  React tab carrying only the `shadcn add` line and the ui.shadcn.com link, as the owner decided.
- **The worker handler check.** No such check exists in the repo: 00372662 deleted `tools/check-worker-size.sh`.
  The plan does not restore it; the final gate measures each handler by hand against 56 MiB (58,720,256 bytes).
- **Five upstream ports have no web primitive** in `packages/ui/registry/bases/base-ui/ui/`: `code-block`,
  `questionnaire`, `toast` and `trace` are in shadcn-upstream's snapshot and are added through `sync-primitives`;
  `form` has no base file upstream, so its web demo composes `Field`, `Input` and `Button`.

## Review Focus

1. A reader whose stored choice is React Native opens a page with no native twin: the page shows no tabs and hides
   nothing. Task 3 pins it.
2. A URL with `?platform=ios&engine=tailwind`: the page falls back to the stored choice, then the default, and the
   next tab press writes a clean URL. Task 1 pins it.
3. A reader or crawler without script: the static HTML holds both tabs' text, the React Native install included.
   Task 3 pins it.
4. A link into the React Native tab with an anchor, the 25 native links to `/docs/installation#add-a-portal-host`:
   the tab opens and the heading is in view. Task 13 pins it.
5. A twin page whose React and React Native API tables share a heading, such as `### StatusIndicator`: every id on
   the page is unique, so the table of contents and anchors reach both. Task 3 pins it.

---

## Page recipes

Tasks 3 to 11 move component pages with one of two recipes. The native page is
`packages/native-ui-docs-web/content/native/components/<name>.mdx`; the web page is
`packages/ui-docs-web/content/docs/components/base/<name>.mdx`.

**Twin page** (a web page exists):

- The page's description, Preview and web content stay as they are. `## Installation`, `## Usage` and
  `## API reference` each become one `<PlatformTabs>` whose `<PlatformTab platform="react">` holds today's section
  body unchanged and whose `<PlatformTab platform="react-native">` holds the native section.
- The native Installation becomes `<NativeAddCommand name="<name>" />` followed by its install notes. Native Usage
  starts with `<NativeDemoSource name="<name>-demo" />`. The native API reference ends with its "Differences from
  the web" and "Differences from upstream" sections as `###` headings.
- A native `<EngineTabs>` block is kept as written. A section that is the same on both, such as a Composition
  tree, is written once outside the tabs.
- Links are rewritten as the moved-content spec's `NATIVE_LINKS` table says (Task 3).
- The page's name leaves `PENDING` in `native-pages.spec.ts`; its native path joins `MOVED` in
  `native-content-moved.spec.ts`.

**Native-only page** (no web page exists): a new web page with the native page's title and description,
`<ExamplePreview name="<name>-demo" />` drawing a new web demo, then the three tabbed sections.

- The web demo is `packages/ui/registry/bases/base-ui/examples/<name>-demo.tsx`, drawn with the site primitive
  `registry/bases/base-ui/ui/<name>.tsx`, with a `registry:example` item in `packages/ui/registry.json`:
  `categories: ["examples"]`, `registryDependencies: ["@shadcn/<name>"]`. It draws what the native demo draws,
  as far as the web primitive allows.
- Installation's React tab holds exactly `pnpm dlx shadcn@latest add <name>` in a `bash` fence and a link
  `[<Title> on ui.shadcn.com](https://ui.shadcn.com/docs/components/base/<name>)`. Usage and API reference hold
  the React Native tab alone.
- The native "Differences from the web" heading becomes "Differences from upstream"; where a page has both
  headings, their bullets merge under the one heading. No sentence is dropped.
- The page joins its sidebar group in `components/base/meta.json`.

---

## BATCH A: shared parts (Tasks 1-3)

### Task 1: The platform choice and the tab families

**Files:**

- Create: `packages/ui/src/site/constants/docs-platforms.ts`, `packages/ui/src/site/types/docs-platform.ts`
- Create: `packages/ui/src/site/lib/platform-choice.ts`, `platform-choice.spec.ts`
- Create: `packages/ui/src/site/hooks/use-platform-choice.ts`
- Modify: `packages/ui/src/site/hooks/use-remembered-choice.ts`
- Create: `packages/ui/src/site/components/navigation/platform-tabs.tsx`, `platform-tabs.browser.spec.tsx`
- Create: `packages/ui/src/site/components/navigation/engine-tabs.tsx`, `engine-tabs.browser.spec.tsx`

**Interfaces:**

- Produces: `DOCS_PLATFORMS = ['react', 'react-native']`, `DEFAULT_DOCS_PLATFORM = 'react'`,
  `DOCS_PLATFORM_LABELS = { react: 'React', 'react-native': 'React Native' }`; `type DocsPlatform`.
- Produces: in `platform-choice.ts`, `PLATFORM_PARAM = 'platform'`, `ENGINE_PARAM = 'engine'`,
  `interface PlatformChoice { platform: DocsPlatform; engine: NativeEngine }`,
  `currentPlatformChoice(fromUrl: URLSearchParams, remembered: PlatformChoice): PlatformChoice` (a valid URL value
  wins, field by field) and `platformChoiceHref(pathname: string, search: string, choice: PlatformChoice): string`
  (keeps every other key; drops `platform` at `react`, drops `engine` at `nativewind` and whenever `platform` is
  `react`).
- Produces: `useRememberedDocsPlatform(): DocsPlatform` and `rememberDocsPlatform(platform: DocsPlatform): void`,
  stored under `zui:platform`; the engine keeps `useRememberedEngine` and `zui:native-engine`.
- Produces: `usePlatformChoice(): PlatformChoice & { choose(next: Partial<PlatformChoice>): void }`. It reads the
  URL only once hydrated, as `useCurrentStyle` does; `choose` calls `useHost().replace(platformChoiceHref(...))`
  and stores each changed field.
- Produces: `PlatformTabs`, `PlatformTabsList`, `PlatformTabsTrigger` (`platform`), `PlatformTabsContent`
  (`platform`), and `EngineTabs`, `EngineTabsList`, `EngineTabsTrigger` (`engine`), `EngineTabsContent` (`engine`),
  with `data-slot` `platform-tabs`, `platform-tabs-list`, `platform-tabs-trigger`, `platform-tabs-content` and the
  `engine-tabs-*` twins. A root holding no list part draws a list with one trigger per content part it holds. A
  root selects the choice's platform, or its first content part's when it holds none for the choice, without
  writing the URL. Every content part stays mounted (Base UI `keepMounted`). Each root puts its URL reading under
  its own `Suspense`, whose fallback draws the defaults.

- [ ] **Step 1: Write the failing specs**

`platform-choice.spec.ts`:

```ts
it('takes a valid URL value over the remembered one, field by field', () => {
  const remembered = { platform: 'react-native', engine: 'uniwind' } as const;
  expect(currentPlatformChoice(new URLSearchParams('engine=nativewind'), remembered)).toEqual({
    platform: 'react-native',
    engine: 'nativewind',
  });
});
it('passes over a value outside the set', () => {
  const remembered = { platform: 'react', engine: 'nativewind' } as const;
  expect(currentPlatformChoice(new URLSearchParams('platform=ios&engine=tailwind'), remembered)).toEqual(remembered);
});
it('drops the defaults and the engine under React, keeping the other keys', () => {
  expect(platformChoiceHref('/docs/x', 'style=lyra', { platform: 'react-native', engine: 'uniwind' })).toBe(
    '/docs/x?style=lyra&platform=react-native&engine=uniwind',
  );
  expect(
    platformChoiceHref('/docs/x', 'platform=react-native&engine=uniwind', { platform: 'react', engine: 'uniwind' }),
  ).toBe('/docs/x');
});
```

`platform-tabs.browser.spec.tsx`, on `createMemoryHost({ href })` from `registry/bases/base-ui/lib/memory-host`:
`it('opens on React with both panels in the document')`;
`it('writes ?platform=react-native on React Native and stores it under zui:platform')`;
`it('moves every tab set on the page together')` (two roots, one press);
`it('opens on the URL platform over the stored one')`;
`it('shows the React Native panel of a set that holds it alone while the choice is React')`.
`engine-tabs.browser.spec.tsx`: `it('writes &engine=uniwind beside platform=react-native and stores zui:native-engine')`;
`it('opens on the stored engine where the URL names none')`.

- [ ] **Step 2: Run them; expected FAIL on the missing modules**

Run: `run "pnpm nx run @zeroxsolutions/ui:test -- src/site/lib/platform-choice.spec.ts src/site/components/navigation/platform-tabs.browser.spec.tsx src/site/components/navigation/engine-tabs.browser.spec.tsx"`

- [ ] **Step 3: Implement the Interfaces above**

The tab families draw `Tabs`, `TabsList variant="line"`, `TabsTrigger` and `TabsContent` from
`registry/bases/base-ui/ui/tabs`; the existing `components/data-display/engine-tabs.tsx` of
`native-ui-docs-web` stays untouched until Task 18.

- [ ] **Step 4: Run the same command; expected PASS.** Then `run "pnpm nx run-many -t typecheck lint -p @zeroxsolutions/ui"`.

- [ ] **Step 5: Commit** the files above as `feat(ui): the platform and engine tabs of the docs site`.

### Task 2: The native install, demo source and Markdown in the site package

**Files:**

- Create: `packages/ui/src/site/lib/native-install.ts`, `native-install.spec.ts` (the functions of
  `packages/native-ui-docs-web/src/lib/native-install.ts`, retyped below)
- Create: `packages/ui/src/site/components/data-display/native-add-command.tsx`,
  `native-add-command.browser.spec.tsx`, `components-json.tsx`, `native-demo-source.tsx`
- Create: `packages/ui/src/site/lib/remark-native-demo-source.ts`, `remark-native-demo-source.spec.ts`
- Create: `packages/ui/src/site/lib/platform-markdown.tsx`
- Modify: `packages/ui/src/site/lib/rehype-docs-code.ts`, `rehype-docs-code.spec.ts`,
  `packages/ui/src/site/lib/page-markdown.ts`

**Interfaces:**

- Consumes: Task 1's `usePlatformChoice`, `EngineTabs*`, `PlatformTabs*`.
- Produces: `interface NativeInstallOf { engine: NativeEngine; style: PlatformStyle<'web'>; origin: string }`,
  `nativeInstallItems`, `nativeAddCommands`, `nativeComponentsJson`, with today's signatures and output.
- Produces: `NativeAddCommand({ name, origin, className })`, engine from `usePlatformChoice`, style from
  `useCurrentStyle('web')`, fallback `nativewind` and `nova`; `ComponentsJson({ engine, origin, className })`;
  `NativeDemoSource({ name, code, language, lines, className })`, a `SourceCodeCard` titled `<name>.tsx`. Every part
  of the three carries `data-slot` (`native-add-command`, `components-json`, `native-demo-source`, and each part's
  `<root>-<part>`).
- Produces: `remarkNativeDemoSource({ demoSource })`, which gives each `NativeDemoSource` its `code`.
  `rehypeDocsCode` adds `NativeDemoSource` to `SOURCE_COMPONENTS` and reads it with `nativeDemoSourceOf`, keeping
  `NativePreview` until Task 18.
- Produces: `platformMarkdownComponents({ origin }: { origin: string })`, the Markdown form of `PlatformTabs`
  (each tab under `### React` and `### React Native`), `PlatformTab`, `EngineTabs` (each engine under its bold
  label), `EngineTab`, `NativeAddCommand` (both commands once per engine, in `nova`), `ComponentsJson` and
  `NativeDemoSource` (a `tsx` fence titled `<name>.tsx`), each calling `asMarkdown()` as
  `apps/registry-native-ui-docs-zone/src/lib/native-page-markdown.ts` does.
- Produces: `pageMarkdown(page: MarkdownPage, components?: Record<string, unknown>): Promise<string>`, passing
  `components` to `getText('processed', { components })`.

- [ ] **Step 1: Write the failing specs**

```ts
// native-install.spec.ts
it('adds an item by its URL in the engine and the style', () => {
  expect(
    nativeAddCommands('status-indicator', { engine: 'uniwind', style: 'lyra', origin: 'https://ui.zeroxsolutions.com' })
      .url,
  ).toBe('pnpm dlx shadcn@latest add https://ui.zeroxsolutions.com/r/styles/uniwind-lyra/status-indicator.json');
});
```

`native-add-command.browser.spec.tsx`: `it('names nativewind-nova where the URL names nothing')`;
`it('names uniwind-lyra under ?platform=react-native&engine=uniwind&style=lyra')`; both read the URL tab's command.
`remark-native-demo-source.spec.ts`: the cases of the native package's spec, on `NativeDemoSource`.
`rehype-docs-code.spec.ts`: `it("gives a NativeDemoSource its demo's source and lines")` and
`it('fails a NativeDemoSource naming no demo')`.

- [ ] **Step 2: Run them; expected FAIL**

Run: `run "pnpm nx run @zeroxsolutions/ui:test -- src/site/lib/native-install.spec.ts src/site/components/data-display/native-add-command.browser.spec.tsx src/site/lib/remark-native-demo-source.spec.ts src/site/lib/rehype-docs-code.spec.ts"`

- [ ] **Step 3: Implement the Interfaces above**

- [ ] **Step 4: Run the same command; expected PASS.** Then `run "pnpm nx run-many -t typecheck lint -p @zeroxsolutions/ui"`.

- [ ] **Step 5: Commit** as `feat(ui): the native install and demo source in the site package`.

### Task 3: Wire the tabs into both apps, the content specs, and the first page

**Files:**

- Modify: `apps/registry-ui/src/mdx-components.tsx`, `apps/registry-editor-docs-zone/src/mdx-components.tsx`
- Modify: `apps/registry-ui/source.config.ts`, `apps/registry-editor-docs-zone/source.config.ts`
- Modify: `apps/registry-ui/src/lib/source.ts`, `apps/registry-editor-docs-zone/src/lib/source.ts`
- Create: `packages/ui-docs-web/src/lib/native-pages.spec.ts`, `native-content-moved.spec.ts`,
  `packages/ui-docs-web/src/test/native-content.ts`
- Modify: `packages/ui-docs-web/content/docs/components/base/status-indicator.mdx`
- Create: `apps/registry-ui-e2e/src/platform-tabs.spec.ts`

**Interfaces:**

- Consumes: Tasks 1 and 2.
- Produces: the MDX elements `PlatformTabs`, `PlatformTab` (= `PlatformTabsContent`), `EngineTabs`, `EngineTab`
  (= `EngineTabsContent`), `NativeAddCommand`, `ComponentsJson` and `NativeDemoSource`, in both apps, the origin
  bound to each app's `registryHomepage`.
- Produces: both collections compile with `includeProcessedMarkdown: { output: 'function' }` and
  `remarkNativeDemoSource` with `nativeDemoSourceOf`; `docsLlms` renders with `platformMarkdownComponents`.
- Produces, in `native-pages.spec.ts`: `PENDING: ReadonlySet<string>`, the native items whose page has no React
  Native tab yet. Every later content task deletes its names. Cases:
  `it('gives every native component a page with a React Native tab')` over each item of
  `packages/native-ui/registry.json` of type `registry:ui`, `registry:component` or `registry:theme` whose first
  file is not under `src/registry/icons/`, outside `PENDING`: a page at `content/docs/components/base/<name>.mdx`
  or editor-docs-web's `content/docs/editor/<name>.mdx` holding `<PlatformTab platform="react-native">`;
  `it('keeps no pending name that has its tab')`;
  `it('names no item the native registry lacks')` over every `NativeAddCommand name`;
  `it('leaves no /native/ link in the content')` over both packages' `content/` (`](/native` and `href="/native`);
  `it('gives each upstream port a React tab of the shadcn add line and its ui.shadcn.com page alone')` over the 65,
  read as `snapshot/registry-ui-items.json` of shadcn-upstream less the web registry's names;
  `it('gives theme, text and icon no React tab')`.
- Produces, in `native-content-moved.spec.ts`: `MOVED: Record<string, string>`, a native content path under
  `packages/native-ui-docs-web/content/native` to its target page from the repo root; `DROPPED`, the sentences the
  spec drops; and `it('keeps every sentence of each moved native page')`.
- Produces, in `test/native-content.ts`: `nativeUnits(mdx: string, nativeOnly: boolean): string[]` and
  `pageText(mdx: string): string`. A unit is a sentence of prose, a table row or a whole fenced block, after: the
  frontmatter dropped but for a native-only page's description; lines that are only a `NativePreview`,
  `AddCommand`, `EngineTabs`, `EngineTab`, `ComponentsJson` or `ComponentsList` tag dropped; heading markers
  stripped; "Differences from the web" read as "Differences from upstream" on a native-only page; links rewritten
  by `NATIVE_LINKS`; whitespace collapsed. `pageText` strips heading markers and collapses whitespace.
  `NATIVE_LINKS`, in order:

| Native link                               | Becomes                                                   |
| ----------------------------------------- | --------------------------------------------------------- |
| `/native/components/<engine>/<editor>`    | `/docs/editor/<editor>?platform=react-native`             |
| `/native/components/<engine>/<name>#<id>` | `/docs/components/base/<name>?platform=react-native#<id>` |
| `/native/components/<engine>`             | `/docs/components/base`                                   |
| `/native/docs/installation#<id>`          | `/docs/installation?platform=react-native#<id>`           |
| `/native/docs/brand-marks`                | `/docs/packages/icons?platform=react-native`              |
| `/native/docs`                            | `/docs`                                                   |

`<editor>` is `document-editor`, `email-editor` or `sms-editor`; `#<id>` and the anchor are optional.

- [ ] **Step 1: Write the failing specs and the pilot**

`PENDING` starts as every name of the 118 native pages. Move `status-indicator` by the twin recipe, delete it from
`PENDING` and add `'components/status-indicator.mdx'` to `MOVED`. `platform-tabs.spec.ts`, on
`/docs/components/base/status-indicator`:

```ts
test('React is selected and shows the web command', ...);            // '@zui/status-indicator', no ?platform
test('React Native shows both forms and moves every tab set', ...);
// 'pnpm dlx shadcn@latest add @zui/status-indicator' and '/r/styles/nativewind-nova/status-indicator.json';
// URL has platform=react-native; Usage and API reference show their React Native panels
test('Uniwind writes &engine=uniwind and the URL form names uniwind-nova', ...);
test('a reload keeps both, and another page keeps them from storage', ...);
test('a style change keeps the keys and moves the URL form to nativewind-lyra', ...);
test('a page with no twin has no tabs, with React Native stored', ...); // /docs/components/base/shadcn-cli-tabs
test('the static HTML holds both tabs', ...);        // request.get: both commands in the body
test('every id on a twin page is unique', ...);
test("a page's .md prints ### React and ### React Native and no PlatformTab", ...);
```

- [ ] **Step 2: Run them; expected FAIL**

Run: `run "pnpm nx run @zeroxsolutions/ui-docs-web:test -- src/lib/native-pages.spec.ts src/lib/native-content-moved.spec.ts"`
(expected FAIL until the wiring and the pilot exist: the pilot's tab, then its sentences) and
`run "pnpm nx run @zeroxsolutions/registry-ui-e2e:e2e -- src/platform-tabs.spec.ts"` (FAIL: no tabs).

- [ ] **Step 3: Wire both apps as the Interfaces say, and finish the pilot page**

- [ ] **Step 4: Run both commands; expected PASS.** Then
      `run "pnpm nx run-many -t typecheck lint -p @zeroxsolutions/registry-ui @zeroxsolutions/registry-editor-docs-zone @zeroxsolutions/ui-docs-web @zeroxsolutions/registry-ui-e2e"`.

- [ ] **Step 5: Commit** as `feat(registry-ui): react native tabs on the status indicator page`.

> **BATCH A ENDS.** One combined review of Tasks 1-3's commits, one fix round committed, and the review server
> started once to see `/docs/components/base/status-indicator` in both tabs. Then Batch B.

---

## BATCH B: content moves (Tasks 4-13)

Every task in this batch follows the Page recipes, deletes its names from `PENDING`, adds its pages to `MOVED`,
and verifies with:

Run: `run "pnpm nx run @zeroxsolutions/ui-docs-web:test -- src/lib/native-pages.spec.ts src/lib/native-content-moved.spec.ts"`
Expected: FAIL after Step 1 (the names out of `PENDING` have no tab; the `MOVED` pages lack their sentences), PASS
after the move. Then `run "pnpm nx run-many -t typecheck lint -p @zeroxsolutions/ui-docs-web @zeroxsolutions/ui"`.
A task adding web demos also runs `run "pnpm nx run @zeroxsolutions/ui:test -- src/build"`, whose registry and
family checks cover the new examples, and expects PASS.

### Task 4: Twin pages, Data display and Data entry

**Files:** the web pages of `chat-message`, `code-card`, `data-table`, `data-table-column-header`, `detail-card`,
`pressable-card`, `file-tree`, `file-type-icon`, `font-preview`, `image-preview`, `markdown-view`, `tree-item`,
`avatar-picker`, `emoji-appearance-toggle-group`, `emoji-picker`, `language-combobox`, `language-toggle-group`,
`number-field`, `one-time-code-input`, `password-input`, `record-field-group`, `tag-input`, `width-handle` (23);
both specs' lists.

- [ ] **Step 1:** Delete the 23 names from `PENDING` and add their `MOVED` entries; run; expected FAIL.
- [ ] **Step 2:** Move each page by the twin recipe.
- [ ] **Step 3:** Run; expected PASS. Typecheck and lint.
- [ ] **Step 4:** Commit as `docs(ui-docs-web): react native tabs on data display and entry pages`.

### Task 5: Twin pages, Feedback, General, Layout and Navigation

**Files:** the web pages of `copy-button`, `password-strength-card`, `permission-card`, `reasoning-collapsible`,
`unsaved-changes-toolbar`, `unsaved-indicator`, `animated-grid-pattern`, `meteors`, `chat-suggestion-item`,
`collapsible-card`, `icon-label`, `icon-media`, `center`, `floating-toolbar`, `page-container`,
`panel-field-group`, `panel-header`, `panel-row`, `responsive-grid`, `scrollable-list`, `closable-tab`,
`command-menu`, `tab-bar` (23); both specs' lists.

- [ ] **Step 1:** Delete the 23 names from `PENDING`, add their `MOVED` entries; run; expected FAIL.
- [ ] **Step 2:** Move each page by the twin recipe.
- [ ] **Step 3:** Run; expected PASS. Typecheck and lint.
- [ ] **Step 4:** Commit as `docs(ui-docs-web): react native tabs on the remaining twin pages`.

### Task 6: The native-only groups, Foundations and Actions

**Files:**

- Create: `packages/ui-docs-web/src/lib/native-only-items.ts`, `native-only-items.spec.ts`
- Create: `packages/ui-docs-web/src/constants/native-item-summaries.ts` (the 68 native-only entries of
  `packages/native-ui-docs-web/src/constants/native-item-summaries.ts`)
- Modify: `packages/ui-docs-web/src/components/data-display/components-list.tsx`,
  `packages/ui-docs-web/src/lib/components-list-markdown.ts`, `packages/ui-docs-web/package.json` (a
  `@zeroxsolutions/native-ui` `workspace:*` dependency), `content/docs/components/base/meta.json`
- Create: the pages and web demos of `theme`, `text`, `icon`, `direction`, `button`, `button-group`, `toggle`,
  `toggle-group`; `packages/ui/registry.json` example items
- Modify: `apps/registry-ui-e2e/src/platform-tabs.spec.ts`

**Interfaces:**

- Produces: `nativeOnlyListItems(writtenDocsPage: (href: string) => string | undefined): RoleItem[]`, every
  native item of type `registry:ui` or `registry:theme` outside the icons that the web registry lacks, in the
  sidebar's order, category `Primitives` or `React Native foundations`, description from `NATIVE_ITEM_SUMMARIES`,
  href `/docs/components/base/<name>`. A server module. The components list and its Markdown append it after the
  web items.

- [ ] **Step 1: Write the failing cases**

`native-only-items.spec.ts`: `it('lists the 65 ports under Primitives and theme, text and icon under React Native foundations')`
(counts 65 and 3); `it('throws for an item with no summary')`. In `platform-tabs.spec.ts`:
`test('a native-only page has the React Native tab alone and a Preview that draws')` on `/docs/components/base/text`.
Delete the 8 names from `PENDING`, add their `MOVED` entries.

- [ ] **Step 2:** Run the batch command and `src/lib/native-only-items.spec.ts`, and
      `run "pnpm nx run @zeroxsolutions/registry-ui-e2e:e2e -- src/platform-tabs.spec.ts"`; expected FAIL.
- [ ] **Step 3:** Implement `nativeOnlyListItems`, add the two sidebar groups, and write the 8 pages by the
      native-only recipe. `text`, `icon` and `theme` have web demos of what the item draws: a line of text in the
      style's font, an icon at each size, the theme's colours; they install no web primitive.
- [ ] **Step 4:** Run the same; expected PASS. Typecheck and lint `@zeroxsolutions/ui-docs-web`, `@zeroxsolutions/ui`.
- [ ] **Step 5:** Commit as `docs(ui-docs-web): the native-only foundations and actions pages`.

### Task 7: Native-only Forms

**Files:** pages and web demos of `label`, `field`, `form`, `questionnaire`, `input`, `input-group`, `input-otp`,
`textarea`, `checkbox`, `radio-group`, `select`, `native-select`, `combobox`, `slider`, `calendar`, `switch` (16);
create `packages/ui/registry/bases/base-ui/ui/questionnaire.tsx`; `packages/ui/registry.json`; both specs' lists;
`meta.json`.

- [ ] **Step 1:** Delete the 16 names from `PENDING`, add their `MOVED` entries; run; expected FAIL.
- [ ] **Step 2:** Create `ui/questionnaire.tsx` empty and run `run "pnpm nx run @zeroxsolutions/ui:sync-primitives"`,
      which writes it from shadcn-upstream; `src/build/primitives.spec.ts` then holds it to upstream. The `form` demo
      composes `Field`, `Input` and `Button`, since upstream's base has no form file.
- [ ] **Step 3:** Write the 16 pages by the native-only recipe.
- [ ] **Step 4:** Run the batch command and `src/build`; expected PASS. Typecheck and lint.
- [ ] **Step 5:** Commit as `docs(ui-docs-web): the native-only form pages`.

### Task 8: Native-only Display

**Files:** pages and web demos of `alert`, `avatar`, `badge`, `card`, `empty`, `item`, `kbd`, `table`, `chart`,
`code-block`, `attachment` (11); `ui/code-block.tsx` through `sync-primitives`; registry, specs, `meta.json`.

- [ ] **Step 1:** Delete the 11 names from `PENDING`, add their `MOVED` entries; run; expected FAIL.
- [ ] **Step 2:** Add `ui/code-block.tsx` as Task 7 added `questionnaire`; write the 11 pages.
- [ ] **Step 3:** Run the batch command and `src/build`; expected PASS. Typecheck and lint.
- [ ] **Step 4:** Commit as `docs(ui-docs-web): the native-only display pages`.

### Task 9: Native-only messages and status

**Files:** pages and web demos of `bubble`, `marker`, `message`, `message-scroller`, `trace`, `progress`,
`spinner`, `sonner`, `toast`, `separator`, `skeleton` (11); `ui/trace.tsx` and `ui/toast.tsx` through
`sync-primitives`; registry, specs, `meta.json`.

- [ ] **Step 1:** Delete the 11 names from `PENDING`, add their `MOVED` entries; run; expected FAIL.
- [ ] **Step 2:** Add the two primitives; write the 11 pages.
- [ ] **Step 3:** Run the batch command and `src/build`; expected PASS. Typecheck and lint.
- [ ] **Step 4:** Commit as `docs(ui-docs-web): the native-only message and status pages`.

### Task 10: Native-only Layout, Disclosure and Overlays

**Files:** pages and web demos of `aspect-ratio`, `scroll-area`, `carousel`, `resizable`, `accordion`,
`collapsible`, `alert-dialog`, `dialog`, `sheet`, `drawer`, `popover`, `tooltip`, `hover-card` (13); registry,
specs, `meta.json`.

- [ ] **Step 1:** Delete the 13 names from `PENDING`, add their `MOVED` entries; run; expected FAIL.
- [ ] **Step 2:** Write the 13 pages.
- [ ] **Step 3:** Run the batch command and `src/build`; expected PASS. Typecheck and lint.
- [ ] **Step 4:** Commit as `docs(ui-docs-web): the native-only layout and overlay pages`.

### Task 11: Native-only Menus and Navigation

**Files:** pages and web demos of `dropdown-menu`, `context-menu`, `menubar`, `command`, `tabs`,
`navigation-menu`, `sidebar`, `breadcrumb`, `pagination` (9); registry, specs, `meta.json`.

- [ ] **Step 1:** Delete the 9 names from `PENDING`, add their `MOVED` entries; run; expected FAIL.
- [ ] **Step 2:** Write the 9 pages. `PENDING` then holds the three editors alone.
- [ ] **Step 3:** Run the batch command and `src/build`; expected PASS. Typecheck and lint.
- [ ] **Step 4:** Commit as `docs(ui-docs-web): the native-only menu and navigation pages`.

### Task 12: The native editors in the editor pages

**Files:**

- Modify: `packages/editor-docs-web/content/docs/editor/document-editor.mdx`, `email-editor.mdx`, `sms-editor.mdx`
- Modify: `packages/ui-docs-web/src/lib/native-pages.spec.ts`, `native-content-moved.spec.ts`
- Modify: `apps/registry-editor-docs-zone-e2e/src/editor-pages.spec.ts`
- Modify: `apps/registry-editor-docs-zone/src/lib/source.spec.ts`: its API reference check skips the React Native
  tab, as registry-ui's does since Task 3

- [ ] **Step 1: Write the failing cases.** Delete the three editors from `PENDING` (it is now empty) and add
      `components/document-editor.mdx`, `components/email-editor.mdx`, `components/sms-editor.mdx` to `MOVED`. In
      `editor-pages.spec.ts`: `test("each editor page's React Native tab installs @zui/<editor> and shows its setup")`,
      for each editor: choosing React Native shows `pnpm dlx shadcn@latest add @zui/<editor>`, and choosing Uniwind
      shows the Uniwind `metro.config.js` change and the `@source not` line.
- [ ] **Step 2:** Run the batch command and
      `run "pnpm nx run @zeroxsolutions/registry-editor-docs-zone-e2e:e2e -- src/editor-pages.spec.ts"`; expected FAIL.
- [ ] **Step 3:** Move each native editor page by the twin recipe. Inside its React Native tabs: the
      `metro.config.js` changes per engine with the two errors each prevents; the NativeWind `content` exclusion and
      the Uniwind `@source not` line; the note that `content-features.ts` is the app's own after the first install; the
      camera usage string for `app.json`; `NativeUpload` and `NativeFile` under Uploads; placing the toolbar and the
      panels-and-layouts table; the native API tables; "Differences from upstream". The web pages' list of
      `components/editor/native/` files stays in the React tab's manual install.
- [ ] **Step 4:** Run the same; expected PASS. Typecheck and lint `@zeroxsolutions/editor-docs-web`,
      `@zeroxsolutions/registry-editor-docs-zone`.
- [ ] **Step 5:** Commit as `docs(editor-docs-web): react native tabs on the editor pages`.

### Task 13: The docs pages and the icons page

**Files:**

- Modify: `packages/ui-docs-web/content/docs/index.mdx`, `installation.mdx`, `packages/icons.mdx`,
  `components/base/index.mdx`
- Modify: `packages/ui/src/site/components/data-display/icon-gallery.tsx`, `icon-gallery.browser.spec.tsx`,
  `packages/ui-docs-web/src/components/data-display/web-icon-gallery.tsx`
- Modify: `native-content-moved.spec.ts`; `apps/registry-ui-e2e/src/docs.spec.ts`

**Interfaces:**

- Produces: `IconGallery` takes `nativeOrigin?: string`; with it, `IconGalleryInstall` holds `PlatformTabs` whose
  React Native tab is `<NativeAddCommand name={picked}>`, the native item of the same name. `WebIconGallery`
  passes `registryHomepage`.

- [ ] **Step 1: Write the failing cases.** In `MOVED`: `docs/index.mdx` to `content/docs/index.mdx`,
      `docs/installation.mdx` to `content/docs/installation.mdx`, `docs/brand-marks.mdx` to
      `content/docs/packages/icons.mdx`, `components/index.mdx` to `content/docs/components/base/index.mdx`. In
      `DROPPED`, with the reason "the zone's engine switch and live preview, which the change removes", exactly these
      sentences of `docs/index.mdx`: "The previews have no QR code for a phone.", "A component page is read under one
      engine, and the NativeWind / Uniwind switch in the header, or in its Menu on a narrow screen, moves it to the
      other.", "Each component page opens on a live preview: the item's demo drawn by React Native for Web, in the style
      the header's picker shows and the site's light or dark mode.", "Its Code tab holds the demo's source.", "A web
      build can differ from a device in fonts, shadows and gestures, so check an item on iOS and Android before relying
      on a detail the preview shows." Add `it('moves every native page')`: every `.mdx` under the native content is a
      `MOVED` key. `icon-gallery.browser.spec.tsx`: `it("installs the picked icon's native twin in the React Native tab")`.
      `docs.spec.ts`: `test('a link into the React Native installation opens the tab at its heading')` on
      `/docs/installation?platform=react-native#add-a-portal-host`, heading "Add a portal host" in view;
      `test("the installation's Uniwind tab says how to write Uniwind's types before a typecheck")`, ported from the
      native zone's `native-docs.spec.ts`;
      `test("a table of contents entry for a heading in the hidden tab opens that tab and scrolls to it")` on
      `/docs/components/base/status-indicator`, the React Native `StatusIndicator` entry pressed while React is
      selected: the mechanism that opens a tab for a heading on load also answers an in-page hash change.
- [ ] **Step 2:** Run the batch command, `src/site/components/data-display/icon-gallery.browser.spec.tsx` in
      `@zeroxsolutions/ui`, and `src/docs.spec.ts` in `@zeroxsolutions/registry-ui-e2e`; expected FAIL.
- [ ] **Step 3:** `/docs` gains `## React Native` with the native introduction, its engine table, the sentence
      "[Components](/docs/components/base) lists every item.", the QR paragraph's two sentences on SDK 56 and on
      installing an item into an app, and the macOS and Windows paragraph. `/docs/installation` wraps today's body in the React tab and the native page's body
      in the React Native tab. `/docs/packages/icons` gains React Native tabs in Installation, Usage and API reference
      with brand marks' content and its "Differences from the web". The components index gains a React Native tab
      holding "Each component also installs `utils`, which gives it `cn`."
- [ ] **Step 4:** Run the same; expected PASS. Typecheck and lint.
- [ ] **Step 5:** Commit as `docs(ui-docs-web): react native tabs on the docs and icons pages`.

> **BATCH B ENDS.** One combined review of Tasks 4-13's commits, one fix round committed. The reviewer opens a
> sample of pages from each task on the review server, in both tabs. Then Batch C.

---

## BATCH C: search and registry assets (Tasks 14-15)

### Task 14: One search index, llms and the sitemap

**Files:**

- Modify: `packages/ui/src/site/lib/search-index.ts` (`tag` optional), `apps/registry-ui/src/lib/search-index.ts`,
  `apps/registry-ui/src/lib/search-docs.ts`, `apps/registry-editor-docs-zone/src/lib/search-index.ts`,
  `apps/registry-editor-docs-zone/src/lib/search-docs.ts` (no `tag: 'web'`)
- Modify: `apps/registry-ui/src/app/llms.txt/route.ts`, `llms-full.txt/route.ts` (its comment),
  `apps/registry-ui/src/app/sitemap.xml/route.ts`, `apps/registry-ui/src/routes/sitemap-routes.ts` (its comment),
  `apps/registry-ui/src/routes/native-paths.ts` (drop `nativeSitemapRoute` and `nativeLlmsRoute`)
- Modify: `apps/registry-ui-e2e/src/search.spec.ts`, `llms.spec.ts`, `sitemap.spec.ts`;
  `apps/registry-editor-docs-zone-e2e/src/search.spec.ts`

- [ ] **Step 1: Write the failing cases.** `search.spec.ts`: replace "a web page's search leaves the native pages'
      text out" with `test('a search for a native-only symbol finds its page')`, `TextClassContext` finding
      `/docs/components/base/text`. Editor `search.spec.ts`: `test('a search for NativeUpload finds the email and
  document editor pages')`. `llms.spec.ts`: `/llms.txt` holds no `/native` and no "Native docs". `sitemap.spec.ts`:
      the index names `/docs-sitemap.xml` and `/docs/editor/sitemap.xml` alone, and `/docs-sitemap.xml` lists
      `/docs/components/base/button`.
- [ ] **Step 2:** Run `src/search.spec.ts src/llms.spec.ts src/sitemap.spec.ts` in
      `@zeroxsolutions/registry-ui-e2e` and `src/search.spec.ts` in `@zeroxsolutions/registry-editor-docs-zone-e2e`;
      expected FAIL.
- [ ] **Step 3:** Implement the file changes above.
- [ ] **Step 4:** Run the same; expected PASS. Typecheck and lint the six touched projects.
- [ ] **Step 5:** Commit as `feat(registry-ui): one search index and no native links in llms`.

### Task 15: The native registry JSON in registry-ui, and the asset count

**Files:**

- Modify: `apps/registry-ui/package.json` (`shadcn-build`, `wrangler:build`)
- Create: `tools/check-asset-count.sh`
- Create: `apps/registry-ui-e2e/src/native-registry.spec.ts`, `apps/registry-ui-e2e/src/test/native-registry.ts`

**Interfaces:**

- Produces: `shadcn-build` depends on `@zeroxsolutions/ui:build-registry` and
  `@zeroxsolutions/native-ui:build-registry`, and after today's copy runs
  `cp -R ../../packages/native-ui/dist/r/styles/nativewind-* ../../packages/native-ui/dist/r/styles/uniwind-* public/r/styles/`.
- Produces: `tools/check-asset-count.sh`, run from an app after its OpenNext build, counts the files under
  `.open-next/assets` and `.open-next/cache` as `check-asset-sizes.sh` reads them, prints the count, and exits 1 at
  19,000 or more, 2 with no `.open-next/assets`. registry-ui's `wrangler:build` runs it after
  `check-asset-sizes.sh` and lists it in its inputs.

- [ ] **Step 1: Write the failing cases.** `native-registry.spec.ts` ports the case of the native zone's
      `registry.spec.ts`, with `registryItemNames` from its `test/native-pages.ts` moved into `test/native-registry.ts`:
      every `nativewind-<style>` and `uniwind-<style>` `registry.json` answers 200 with every item, and `button.json`
      answers its files. For the script, in a scratch directory outside the repo: a `.open-next/assets` of 19,000
      empty files, and one of 18,999.
- [ ] **Step 2:** Run `src/native-registry.spec.ts` in `@zeroxsolutions/registry-ui-e2e`; expected FAIL with 404.
      Run the script in each scratch directory; expected "No such file" before it exists.
- [ ] **Step 3:** Implement the Interfaces above.
- [ ] **Step 4:** Run the e2e case; expected PASS. The script exits 1 at 19,000 and 0 at 18,999. Run
      `run "pnpm nx run @zeroxsolutions/registry-ui:wrangler:build"`; expected PASS, the count printed near 17,450.
- [ ] **Step 5:** Commit as `build(registry-ui): serve the native registry and count the assets`.

> **BATCH C ENDS.** One combined review of Tasks 14-15's commits, one fix round committed. Then Batch D.

---

## BATCH D: CI, nx and the review server (Task 16)

### Task 16: The preview exports, the review server and the nx targets

**Files:**

- Modify: `apps/native-preview/package.json`, `apps/native-preview-uniwind/package.json`
- Modify: `tools/review-server.mjs`, `apps/registry-ui/package.json` (`review:serve`)

**Interfaces:**

- Produces: each app's `export` writes `{projectRoot}/dist/web` (`--output-dir dist/web`, outputs to match);
  `@zeroxsolutions/native-preview:serve-static` depends on both apps' `export`, copies `dist/web` to
  `dist/serve/native-preview` and `../native-preview-uniwind/dist/web` to `dist/serve/native-preview-uniwind`, and
  runs `expo serve dist/serve --port 8790`; both apps lose `eas:update`.
- Produces: `review:serve` depends on `@zeroxsolutions/native-preview:serve-static` too; its dependency on the
  native zone's `wrangler:dev` stays until Task 18, so the review server routes `/native*` until the zone goes.
- Produces: the review index drops the native zone's row and the "Native docs" and "Native editor demos"
  sections; its editor matrix gains, for each editor and engine,
  `/docs/editor/<editor>?platform=react-native&engine=<engine>`; the `nativewind-` and `uniwind-` registry rows
  name registry-ui; a "Preview exports" section lists `http://localhost:8790/native-preview/?demo=<demo>` and the
  Uniwind twin for each of `NATIVE_EDITOR_DEMOS`; `PREVIEW_STYLES` is still read from
  `apps/native-preview/preview-style.js`.

- [ ] **Step 1:** Change both apps' `export` outputs alone. Run
      `run "pnpm nx run @zeroxsolutions/native-preview-e2e:e2e -- src/engine.spec.ts"`; expected FAIL, the server
      still serving the zone's folder.
- [ ] **Step 2:** Change `serve-static` and drop `eas:update`. Run the same; expected PASS.
- [ ] **Step 3:** Change the review server and `review:serve`. Run `node --check tools/review-server.mjs`;
      expected no output. Typecheck and lint `@zeroxsolutions/native-preview`, `@zeroxsolutions/native-preview-uniwind`.
- [ ] **Step 4:** Commit as `build(native-preview): export into each app and drop the eas updates`.

> **BATCH D ENDS.** One review of Task 16's commit, one fix round committed, and the review server started once
> to see the preview exports section and the React Native editor matrix. Then Batch E.

---

## BATCH E: the deletion (Tasks 17-19)

The CI job split lands in Task 18, with the e2e project whose tag it names.

### Task 17: Move the native zone's e2e cases

**Files:**

- Create: `apps/native-preview-e2e/src/native-component-demos.spec.ts`
- Modify: `apps/registry-ui-e2e/src/platform-tabs.spec.ts`

- [ ] **Step 1: Write the cases.** Each case of the zone's `native-component-demos.spec.ts`, and its `native-preview.spec.ts`
      cases "the theme page draws the theme's colours and its font weights" and "a demo in its frame opens a dialog,
      which Escape closes back onto its trigger", rewritten to `openDemo(page, '<name>-demo')` from `test/preview.ts`
      on both engines, the frame's `inside(...)` replaced by the page. In `platform-tabs.spec.ts`, the zone's
      `native-urls.spec.ts` case "the form page, whose item ships no files, installs Field under either engine" against
      `/docs/components/base/form`.
- [ ] **Step 2:** Run `src/native-component-demos.spec.ts` in `@zeroxsolutions/native-preview-e2e` and
      `src/platform-tabs.spec.ts` in `@zeroxsolutions/registry-ui-e2e`; expected PASS, as they test behaviour that
      exists. Prove each moved case live by breaking one assertion's expected text, running it red, and restoring it.
- [ ] **Step 3:** Commit as `test(native-preview-e2e): drive the component demos on the exports`.

### Task 18: Delete the native zone, its e2e project and the native docs package

**Files:**

- Delete: `apps/registry-native-ui-docs-zone`, `apps/registry-native-ui-docs-zone-e2e`, `packages/native-ui-docs-web`
- Delete: `packages/ui-docs-web/src/lib/native-content-moved.spec.ts` and the parts of `test/native-content.ts`
  only it reads
- Delete: `packages/native-ui/src/preview/frame-height.ts`, `frame-height.spec.ts`; modify `preview.tsx` (no call),
  `packages/native-ui/src/examples/icon-gallery-channel.ts` (the comment naming the deleted module)
- Modify: `.github/workflows/ci.yml`, `tsconfig.json`, `pnpm-lock.yaml`, `.gitignore`, `AGENTS.md`
- Modify: `packages/ui/src/build/component-families.spec.ts`, `style-overrides.spec.ts`,
  `packages/ui/src/site/lib/home-shader-field.ts` (its comment)
- Modify: `packages/ui/src/site/lib/rehype-docs-code.ts` and its spec (no `NativePreview`),
  `packages/ui/src/site/lib/search-index.ts` (no `tag`), `apps/registry-ui/package.json` (`review:serve` without
  the zone)

- [ ] **Step 1:** Run `src/lib/native-content-moved.spec.ts` in `@zeroxsolutions/ui-docs-web`; expected PASS, the
      last proof that every native sentence has a home.
- [ ] **Step 2:** Delete and modify as above. `ci.yml`: two e2e jobs, `e2e` excluding `tag:e2e-job:native-preview`
      and `e2e-native-preview` excluding `tag:e2e-job:web`, the comment counting two. `tsconfig.json` loses the three
      references; `run "pnpm install"` drops the three importers. `.gitignore` drops the zone's lines. The guard specs
      lose every entry naming a deleted path. `AGENTS.md`: two zones; registry-ui serves the native registry's JSON; the
      native apps export into their own `dist/web`, served on port 8790 for their e2e; `packages/native-ui` publishes
      the registries registry-ui serves; the zone and package bullets go.
- [ ] **Step 3:** Run `run "pnpm nx show projects"`; expected none of the three. Run
      `src/build/component-families.spec.ts src/build/style-overrides.spec.ts src/site/lib/rehype-docs-code.spec.ts`
      in `@zeroxsolutions/ui` and `src/preview` in `@zeroxsolutions/native-ui`; expected PASS. Typecheck and lint
      `@zeroxsolutions/ui`, `@zeroxsolutions/native-ui`, `@zeroxsolutions/registry-ui`.
- [ ] **Step 4:** Commit as `refactor!: delete the native docs zone and its package`, with a `BREAKING CHANGE:`
      footer: `/native` pages answer 404 once the native worker is deleted.

### Task 19: Delete the platform switch and the native platform

**Files:**

- Delete: `packages/ui/src/site/components/navigation/platform-switch.tsx`, `platform-switch.spec.tsx`,
  `packages/ui/src/site/constants/preview-platforms.ts`, `packages/ui/src/site/types/preview-platform.ts`,
  `apps/registry-ui/src/routes/native-paths.ts`, `apps/registry-editor-docs-zone/src/routes/native-paths.ts`,
  `apps/registry-ui-e2e/src/platform-switch.spec.ts`, `apps/registry-ui-e2e/src/native-urls.spec.ts`
- Modify: `packages/ui/src/site/components/layout/zui-header.tsx` and its spec,
  `packages/ui/src/site/providers/site-nav-provider.tsx`, `hooks/use-site-sections.ts`,
  `components/navigation/site-search.tsx` and the specs that build a `SiteNav`,
  `hooks/use-remembered-choice.ts` (no preview platform), `constants/platform-styles.ts` (no `native` key),
  `lib/style-choice.ts` (the native `RegistryStyleOf` takes `PlatformStyle<'web'>`),
  `components/feedback/section-not-found.tsx` (its comment)
- Modify: `apps/registry-ui/src/lib/platform-nav.ts` and spec, `apps/registry-ui/src/providers/platform-nav-provider.tsx`,
  `apps/registry-editor-docs-zone/src/lib/editor-nav.ts` and spec, `src/providers/editor-nav-provider.tsx`
- Modify: `apps/registry-ui/next.config.mjs` (no `/docs/native` redirects),
  `apps/registry-ui/src/app/(app)/docs/not-found.tsx` and `docs/[[...slug]]/page.tsx` (their comments),
  `apps/registry-ui-e2e/src/cross-zone-links.spec.ts`

**Interfaces:**

- Produces: `SiteNav` is `{ home(): string; items(): SiteNavItem[] }`; `locate`, `counterpart` and `withEngine`
  go. `useSiteSections()` returns `{ sections, current }`; `useSitePages(docs: DocsPageGroup[])`; `SiteDocsPages`
  goes. `Platform` is `'web'`, and the functions taking one keep their parameter.

- [ ] **Step 1: Write the failing cases.** `zui-header.browser.spec.tsx`: `it('draws no platform switch')`.
      `cross-zone-links.spec.ts` drops its `/native` case and gains `test('/docs/native answers 404')`.
- [ ] **Step 2:** Run them; expected FAIL.
- [ ] **Step 3:** Delete and modify as above.
- [ ] **Step 4:** Run the two specs and every spec of `src/site` in `@zeroxsolutions/ui`, and
      `src/lib` in both apps; expected PASS. Typecheck and lint `@zeroxsolutions/ui`, `@zeroxsolutions/registry-ui`,
      `@zeroxsolutions/registry-editor-docs-zone`, `@zeroxsolutions/ui-docs-web`, `@zeroxsolutions/editor-docs-web`.
- [ ] **Step 5:** Commit as `refactor(ui)!: one platform in the site, with no web and native switch`.

> **BATCH E ENDS.** One combined review of Tasks 17-19's commits, one fix round committed.

---

## After the last batch

- [ ] **Full gate.** `run "pnpm nx affected -t lint typecheck test build --exclude=tag:build:remote --parallel=1"`
      and `run "pnpm nx format:check --all"`; expected PASS.
- [ ] **Worker sizes.** `run "pnpm nx run-many -t wrangler:build -p @zeroxsolutions/registry-ui @zeroxsolutions/registry-editor-docs-zone --parallel=1"`,
      then `find apps/registry-ui/.open-next/server-functions/default apps/registry-editor-docs-zone/.open-next/server-functions/default -name handler.mjs -exec wc -c {} +`;
      expected each under 58,720,256 bytes. Should the editor zone's exceed it, its native editor sections load
      lazily as 59cb50c0 did, in a commit of their own, before the push.
- [ ] **Push** to PR #153 and wait on CI; expected green, with two e2e jobs.
- [ ] **Review server.** Start `run "pnpm nx run @zeroxsolutions/registry-ui:review:serve --parallel=1"`. Expected:
      `/__review` lists the two zones, the React Native editor matrix and the preview exports;
      `/docs/components/base/button?platform=react-native&engine=uniwind` draws; `/r/styles/uniwind-nova/button.json`
      and `/r/styles/nativewind-vega/text.json` answer 200 with their item's `name`;
      `http://localhost:8790/native-preview/?demo=button-demo` draws. Leave it running for the owner.
- [ ] **Whole-branch review** of every commit since the plan's.
