# One docs site, with React and React Native tabs

Decided 2026-12-05 by the owner. The decisions in this spec are the owner's; the three marked "proposal" are the
writer's, which the owner has seen without objecting, and the owner accepted the two recommendations under
"Decided after review". Lines marked "writer's call" settle a question a builder raised. The builder treats every
kind as settled.

## Intent and why

The registry stops publishing a second docs site for React Native. There is one docs site, the web one, and every
page draws its item with the web demo. Where the item also ships in the native registry, the page's install, usage
and API sections show the React Native code beside the React code, in tabs. In the owner's words, what a reader
sees is one picture, the web, and "chi co code khac thoi" ("only the code differs").

The owner's reasons:

- The native previews in the docs drifted from what a device draws. The web export of `apps/native-preview` puts an
  editor's content into the page's CSS, where a device draws it in a WebView, so the docs showed a picture no phone
  shows.
- Expo Go from the App Store and Google Play opens only the latest SDK, 58, while the native items are pinned to
  SDK 56, so no reader can open a demo on a phone.
- The project is public and has no sponsor, so there is no paid Apple or Google account to ship an own preview app.

## Goals

1. One site on `ui.zeroxsolutions.com`. No Web/Native switch in the header, no page under `/native`, and no native
   preview export in any page.
2. Every web component page keeps its Preview and its web demo as they are today.
3. A page whose item is also published in the native registry shows Tabs, React | React Native, in Installation,
   Usage and API reference. React shows today's web install command and code. React Native shows the native
   install command and code, built from the native registry.
4. Everything the native pages say today is on a web page after the change: install notes, usage, API reference,
   the native editors' setup, and every "Differences from upstream" and "Differences from the web" section.
5. Every public `/native/...` URL answers 301 to the matching web page with the React Native tab selected.
6. `pnpm dlx shadcn@latest add` keeps working for every native item at the URLs it uses today,
   `/r/styles/nativewind-<style>/<name>.json` and `/r/styles/uniwind-<style>/<name>.json`, and through the
   `@zui` entry of a native app's `components.json`.
7. `apps/native-preview`, `apps/native-preview-uniwind` and `apps/native-preview-e2e` stay, as the native code's
   end-to-end tests and as a dev app.

## Non-goals

- A native preview in the docs, in any form: no iframe, no web export, no screenshot of a device.
- Expo Go: no QR code, no EAS update channel a reader opens.
- Paid distribution: no TestFlight build, no Play Store listing, no own preview app.
- Moving native past SDK 56. The pin stays until the nx Expo plugin's range allows a newer SDK.

## Anti-goals

The change fails, even with every check green, if any of these is true after it ships:

- A sentence of native docs content is gone. The native `.mdx` files hold API tables, setup steps and
  "Differences" sections that exist nowhere else. Each one has a home on a web page before
  `packages/native-ui-docs-web` is deleted.
- A `/native/...` URL that production listed in `/native/sitemap.xml` on 2026-12-05 answers 404, or lands on a page
  with the React tab selected.
- `shadcn add` of any native item, in any engine and style, answers anything but the JSON it answers today.
- A native item's behaviour loses end-to-end coverage. The native zone's e2e project drives demos through the docs
  pages' frames; each of those cases is driven against the preview export instead before the project goes.
- The site draws a native demo again by another route, such as a screenshot or a re-hosted export.
- The React tab of a page differs from what the page shows today.

## Constraints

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

## Approaches

### Chosen: one web site, React and React Native tabs on each page

The native content moves into the web pages as tabs. The web demo stays the one picture. The native zone, its
e2e project and the native docs package are deleted; the native registry JSON moves into registry-ui's static
assets at the same paths. This meets every goal, and it removes the only place native and web could disagree in
front of a reader: the preview.

### Rejected: keep the native zone, and draw its previews with the web demos

The native pages would show the web demo in place of the export. The drift goes, but there are still two sites:
two navigations, two search indexes, two sitemaps, a header switch, a worker to deploy and route, and an e2e job
that ran past the hour on its own. A reader on a web page still has to change site to see the native code for the
same item, which is the split the owner wants gone.

### Rejected: keep the native exports, embedded in iframes

This is the site today. The export draws an editor's content in the page's CSS where a device draws it in a
WebView, so the picture drifts from a phone's, and no change to the export makes a browser draw a WebView. It also
keeps two builds of every demo in the deploy.

## The design

### Page anatomy

A component page with a native twin:

```text
Status Indicator
A small decorative dot colored by a semantic status tone ...            [Copy page] [< >]

+---------------------------------------------------------------+
|  Preview | Code                (the web demo, as today)       |
+---------------------------------------------------------------+

## Installation
[ React | React Native ]
  React:         Command | Manual   (today's CodeTabs, unchanged)
  React Native:  [ NativeWind | Uniwind ]
                   @zui | URL       pnpm dlx shadcn@latest add @zui/status-indicator
                 What the CLI writes, from the native page's install notes

## Usage
[ React | React Native ]
  React:         today's usage code and prose
  React Native:  the native page's usage code and prose

## API reference
[ React | React Native ]
  React:         today's tables
  React Native:  the native page's tables, then "Differences from the web"
```

The Preview keeps the web demo's own Code tab. The React Native tab adds a code card holding the native demo's
source, read from `packages/native-ui/src/examples/<name>-demo.tsx`, so a reader sees the native code of the
picture above. It draws no native preview.

API reference is tabbed as well as install and usage, because the native tables differ (a native root takes a
View's props, not a div's) and a native "Differences" section has nowhere else to go. Where a section is the same
on both, such as a Composition tree, it is written once, outside the tabs.

The three tab sets on a page are one control: choosing React Native in Installation selects it in Usage and API
reference too. A page with no native twin shows no tabs and reads as it does today.

The tabs are a site component family in `packages/ui/src/site`, `PlatformTabs` with `PlatformTabsList`,
`PlatformTabsTrigger` and `PlatformTabsContent`, and MDX writes them as `<PlatformTabs>` with
`<PlatformTab platform="react">` and `<PlatformTab platform="react-native">`, as the native pages already write
`<EngineTabs>` and `<EngineTab engine="...">`.

**Proposal 1.** Inside React Native, a second choice, NativeWind | Uniwind, because the two engines publish
different registries and need different install commands and setup. It is the native pages' `EngineTabs`, moved.
A block that is the same on both engines is written once, outside the engine tabs.

### Tab state

| Choice   | URL key    | Values                  | Default, written as no key |
| -------- | ---------- | ----------------------- | -------------------------- |
| Platform | `platform` | `react`, `react-native` | `react`                    |
| Engine   | `engine`   | `nativewind`, `uniwind` | `nativewind`               |
| Style    | `style`    | the eight styles        | as today                   |

A page reads each choice from the URL first, then from the reader's last choice in `localStorage`, then the
default, as `currentStyle` reads the style today. So a pasted link opens on the tab it was copied on, and a reader
who chose React Native keeps it on the next page. Choosing a tab writes the URL with `router.replace`, dropping a
key at its default, and stores the choice. The engine keeps today's `zui:native-engine` key; the platform takes
`zui:platform`. `engine` is written only while `platform=react-native`.

The pages are rendered statically, so the HTML is drawn with the defaults and the client applies the URL's and the
stored choice after hydration, as `NativeAddCommand` does today inside `Suspense`. Both tabs' content is in the
HTML, so a crawler and a reader without script get both.

The style picker in the header drives both tabs. The web and native registries publish the same eight style names,
so `?style=lyra` is `base-lyra` in React and `nativewind-lyra` or `uniwind-lyra` in React Native.

### Where the native install and code come from at build time

- **Install commands.** Built from the item's name, the engine, the style and the registry origin, by
  `nativeInstallItems` and `nativeAddCommands`, which move from `packages/native-ui-docs-web/src/lib/native-install.ts`
  into `packages/ui/src/site/lib`. `NativeAddCommand` and `ComponentsJson` move with them, into
  `packages/ui/src/site/components/data-display`, so both registry-ui and the editor zone render them.
- **Which pages get tabs.** A page gets the React Native tab when its slug names an item in
  `packages/native-ui/registry.json`. A test fails when a native item of type `registry:ui`, `registry:component`
  or `registry:theme` has no page, and when a page names `<PlatformTab platform="react-native">` for a name the
  native registry lacks.
- **The native demo's source.** `rehypeDocsCode` already reads it with `nativeDemoSourceOf` from
  `packages/native-ui/src/examples`. The React Native tab's demo code card uses it, and the page's build fails for
  a demo name that does not exist, as it does today.
- **Usage, API tables and notes.** Hand-written MDX, moved from each native page into the matching web page's
  React Native tab. Links of the form `/native/components/nativewind/<name>` become `/docs/components/base/<name>`,
  and `/native/docs/installation#<id>` becomes `/docs/installation#<id>`, with the platform tab selected by the
  link's query. A test fails for any `/native/` link left in `content/`.
- **The registry JSON.** registry-ui's `shadcn-build` also copies `packages/native-ui/dist/r/styles/nativewind-*`
  and `uniwind-*` into `apps/registry-ui/public/r/styles/`, depending on `@zeroxsolutions/native-ui:build-registry`,
  as the native zone's `shadcn-build` does today. The files are static assets, so they add nothing to the
  handler.

### Native-only items

Of the 118 native component pages, 47 have a web page today, 3 are the native editors, and 68 have no web page.
Of the 68, 65 are shadcn's own primitives ported to native (`button`, `card`, `dialog` and the rest of upstream's
`registry:ui` items), and 3 exist only in native: `text`, `icon` and `theme`.

**Proposal 2.** Each of the 68 gets a page in the web docs at `/docs/components/base/<name>`, in the components
list beside the web items. Its install, usage and API reference show both tabs: the 65 upstream ports get a React tab as "Decided after
review" says, and `text`, `icon` and `theme` show the React Native tab alone. Its Preview
draws a web demo written for the page so the Preview is not empty. For the 65 upstream ports the demo is drawn with
the web primitive the web registry already vendors in `packages/ui/registry/bases/base-ui/ui/`. For `text`, `icon`
and `theme` it is a web demo of what the item draws: a line of text in the style's font, an icon at each size, the
theme's colours. The tab still reads React Native, not a lone panel, so the page looks like its neighbours.

### The editor pages

**Proposal 3.** The native document, email and SMS editor pages merge into `/docs/editor/document-editor`,
`/docs/editor/email-editor` and `/docs/editor/sms-editor` in `packages/editor-docs-web`, as React Native tabs in
Installation, Usage and API reference. The editor zone renders them, and so takes `PlatformTabs`,
`NativeAddCommand` and the engine tabs from `packages/ui/src/site`. Native-only content goes inside the React
Native tab:

- the `metro.config.js` changes, per engine, with the two errors each prevents;
- keeping Tailwind from scanning `components/editor/web/`, the NativeWind `content` exclusion and the Uniwind
  `@source not` line;
- the note that `content-features.ts` is the app's own after the first install;
- the camera usage string for `app.json`;
- `NativeUpload` and `NativeFile` under Uploads;
- placing the toolbar, and the panels-and-layouts table for phone and tablet;
- the native API tables;
- "Differences from upstream".

The web editor pages already list the files under `components/editor/native/` that a native host's bridge uses;
they stay in the React tab's manual install, since they are web files.

### Docs pages that are not component pages

- `/native/docs` (Introduction): its paragraphs on SDK 56 and on macOS and Windows go into `/docs` as a short
  React Native section; its paragraph on the QR code is dropped, since there is no preview.
- `/native/docs/installation`: becomes the React Native tab of `/docs/installation`. The tab wraps the page's
  body, since the two set-ups share no step: Expo app, engine set-up per engine, TypeScript, `components.json`,
  the theme, the fonts, the portal host, the colour scheme and dark mode.
- `/native/docs/brand-marks`: becomes the React Native tab of `/docs/packages/icons`, whose Installation and
  Usage cover the web's brand marks today, with its "Differences from the web".
- `/native/icons/<engine>`: `/icons/base` gains the React Native install of the animated icons. Every web
  animated icon has a native twin at the same `<set>/<file>`, which `web-twins.spec.ts` checks.
- `/native/blocks/<engine>`: neither registry publishes a block, so it redirects to `/blocks/base`.

### Search and llms

- **Search.** One index, registry-ui's `/api/search`, built from every page's `structuredData`, which includes
  both tabs' text. The `tag: 'web'` and the site search's merge of the native zone's `/native/api/search` go. A
  search for `NativeUpload` finds the email and document editor pages.
- **`llms.txt` and `llms-full.txt`.** registry-ui's list every web page and the editor zone's link; the "Native
  docs" heading and link go. A page's Markdown, at `<page>.md` and under the Copy page button, prints both tabs, each
  under a heading, `### React` and `### React Native`, with the React Native install written once per engine.
- **Sitemaps.** The sitemap index names `/docs-sitemap.xml` and `/docs/editor/sitemap.xml`. The 68 new pages are in
  `/docs-sitemap.xml`.
- **Share images.** The 68 new pages get their share image from registry-ui's `/og/docs/...` like any web page.

### Redirects

All are 301s in `apps/registry-ui/next.config.mjs`, beside the existing ones, and keep the request's `?style=`.
registry-ui answers every `/native` path once the native worker's routes are gone.

| From                                                                       | To                                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `/native`                                                                  | `/docs?platform=react-native`                                      |
| `/native/docs`                                                             | `/docs?platform=react-native`                                      |
| `/native/docs/installation`                                                | `/docs/installation?platform=react-native`                         |
| `/native/docs/brand-marks`                                                 | `/docs/packages/icons?platform=react-native`                       |
| `/native/components/:engine`                                               | `/docs/components/base?platform=react-native&engine=:engine`       |
| `/native/components/:engine/:old`, for a renamed item                      | `/docs/components/base/:new?platform=react-native&engine=:engine`  |
| `/native/components/:engine/document-editor`, `email-editor`, `sms-editor` | `/docs/editor/:name?platform=react-native&engine=:engine`          |
| `/native/components/:engine/:name`                                         | `/docs/components/base/:name?platform=react-native&engine=:engine` |
| `/native/icons/:engine`                                                    | `/icons/base?platform=react-native&engine=:engine`                 |
| `/native/blocks/:engine`                                                   | `/blocks/base`                                                     |
| `/native/llms.txt`, `/native/llms-full.txt`                                | `/llms.txt`, `/llms-full.txt`                                      |
| `/native/sitemap.xml`                                                      | `/sitemap.xml`                                                     |
| any of the above with `.md`                                                | the target's `.md`                                                 |
| `/docs/native`, `/docs/native/installation`, `/docs/native/:name`          | the final target, in one hop                                       |

`:engine` matches `nativewind` and `uniwind` only. A redirect writes `engine` even at its default; the page
drops it on its next write. The renamed items are the ones production still lists under
their old names on 2026-12-05: `ai-provider-card` to `pressable-card`, `ai-provider-picker` to `responsive-grid`,
`code-input` to `one-time-code-input`, `editor-tab` to `closable-tab`, `frontmatter-form` to
`record-field-group`, `model-info-card` to `detail-card`, `model-list` to `scrollable-list`, `password-strength`
to `password-strength-card`, and `resize-handle` to `width-handle`. The builder confirms each pair from the
rename commits, such as e02fcf8b and 7b48d615, before writing it.

`/native-preview*`, `/native-static*` and `/og/native/*` were never linked from outside a page, and answer 404.

### What gets deleted

Three nx projects, 266 tracked files:

- `apps/registry-native-ui-docs-zone`, 54 files, with its worker `ui-sdk-registry-native-ui-docs-zone`.
- `apps/registry-native-ui-docs-zone-e2e`, 26 files, after its cases move (see e2e coverage).
- `packages/native-ui-docs-web`, 186 files, after its content moves: 118 component pages, the components index, 3 docs pages, and the
  `src/` that renders them. What survives moves to `packages/ui/src/site`: `native-install.ts`, `NativeAddCommand`,
  `ComponentsJson`, and `EngineTabs` as the engine tabs inside the React Native tab.

Elsewhere:

- `apps/registry-ui/src/routes/native-paths.ts` and `apps/registry-editor-docs-zone/src/routes/native-paths.ts`,
  and the editor zone's `nativeCounterpart`.
- `packages/ui/src/site/components/navigation/platform-switch.tsx` and its spec, the header's use of it, and the
  site nav's `counterpart`.
- The `'native'` platform in `packages/ui/src/site/types/platform.ts` and `constants/platform-styles.ts`, and
  `preview-platforms.ts` with its type, once nothing reads them.
- The search's merge of the native index in `site-search.tsx`.
- In registry-ui: the "Native docs" link in `llms.txt`, the native sitemap in the sitemap index, and the
  `/docs/native` redirects, which the new table replaces.
- `packages/native-ui/src/preview/frame-height.ts` and its spec, and the call in `preview.tsx`: it posts the
  demo's height to the docs page that framed it, and nothing frames it now. The comment in
  `examples/icon-gallery-channel.ts` that names the deleted docs module goes with it.
- The `eas:update` targets of `apps/native-preview` and `apps/native-preview-uniwind`, which publish the app.
- The `e2e-native-docs` job in `.github/workflows/ci.yml`, and `tag:e2e-job:native-docs` from the other two jobs'
  `exclude`.
- The zone's lines in `.gitignore`, `tsconfig.json`'s three references, `pnpm-lock.yaml`'s importers, the zone's
  entries in `packages/ui/src/build/component-families.spec.ts` and `style-overrides.spec.ts`, and the comment in
  `packages/ui/src/site/lib/home-shader-field.ts`.

### What stays

- `apps/native-preview` and `apps/native-preview-uniwind`, with `export` and `serve-static`, as the e2e target
  and a dev app. Their export moves out of the deleted zone into each app's own `dist/web`, and `serve-static`
  serves both from one folder on port 8790, so `apps/native-preview-e2e` keeps its paths
  `/native-preview/` and `/native-preview-uniwind/`.
- `apps/native-preview-e2e`, with its tag `e2e-job:native-preview` and its own CI job.
- `packages/native-ui`: the items, the build that publishes `nativewind-*` and `uniwind-*`, the examples the
  React Native tab prints, and every spec, `web-twins.spec.ts` among them.
- The native registry JSON at `/r/styles/nativewind-<style>/` and `/r/styles/uniwind-<style>/`, now served by
  registry-ui.
- The editor zone, `apps/registry-editor-docs-zone`, and its routes.

### CI and nx changes

- `ci.yml`: two e2e jobs, `e2e` (excluding `tag:e2e-job:native-preview`) and `e2e-native-preview` (excluding
  `tag:e2e-job:web`). The comment above them counts two.
- `cd.yml` needs no edit: it deploys every project with `wrangler:deploy`, and the zone no longer has one.
- registry-ui: `shadcn-build` copies the native registry too and depends on
  `@zeroxsolutions/native-ui:build-registry`; `wrangler:build` runs the asset-count check; `review:serve` no longer
  depends on the native zone's `wrangler:dev`.
- `check-zone-routes` keeps working with one `*-zone` app left; its inputs drop nothing, since they glob.
- `native-preview` and `native-preview-uniwind`: `export` outputs to `{projectRoot}/dist/web`; the native zone's
  `dev`, `build` and `wrangler:build` dependencies on them go with the zone.

### The cutover

Cloudflare gives a request to a worker route before the custom domain, so the native worker keeps answering
`/native*` and `/r/styles/nativewind-*` until it is deleted, even after the zone leaves the repo and CD stops
deploying it. The order is:

1. Deploy registry-ui with the native JSON in its assets and the redirects, and the editor zone with its merged
   pages. Nothing changes for a reader yet, since the native worker's routes still win.
2. Check what registry-ui will answer before it answers it: the e2e suite against a local `wrangler:dev`, and a
   `shadcn add` of one item per engine against the review server.
3. Delete the worker with `wrangler delete --name ui-sdk-registry-native-ui-docs-zone`, run by the owner, since CD
   creates and removes nothing. Its routes go with it, and registry-ui answers.
4. Fetch every URL of the saved 2026-12-05 `/native/sitemap.xml`, and one JSON per engine and style, and expect a
   301 to the table's target and a 200 respectively.

### The review server

`tools/review-server.mjs` reads the zones from `apps/*-zone`, so it routes the remaining two with no edit to its
routing. Its index changes:

- the native zone's row and its "Native docs" and "Native editor demos" sections go;
- the editor matrix gains the React Native tab, as `?platform=react-native&engine=<engine>`, for each editor;
- the registry JSON rows for `nativewind-` and `uniwind-` name registry-ui as their server;
- a section lists the preview exports at `http://localhost:8790/native-preview/?demo=<demo>`, served by
  `native-preview:serve-static`, for the owner to open a native demo by hand;
- it reads `PREVIEW_STYLES` from `apps/native-preview/preview-style.js`, which stays.

### E2E coverage

In `apps/registry-ui-e2e`:

- **Tabs.** On a page with a twin, React is selected and shows today's command; choosing React Native shows
  `pnpm dlx shadcn@latest add @zui/<name>` and the URL form under `/r/styles/nativewind-<style>/`, writes
  `?platform=react-native`, and selects React Native in Usage and API reference too. Choosing Uniwind writes
  `&engine=uniwind` and changes the URL form to `uniwind-<style>`. A reload keeps both. Opening another page keeps
  them from storage. Changing the style changes both tabs' URLs. A page with no twin has no tabs. A native-only
  page has the React Native tab alone and a Preview that draws.
- **Redirects.** Each row of the table, the renamed names and both `/docs/native` forms, by status and
  `Location`, with `?style=` carried through.
- **Registry.** One native item per engine and style answers 200 with JSON whose `name` is the item's, which is
  what the native zone's `registry.spec.ts` checks today.
- **Search and llms.** A search for a native-only symbol finds its page; `llms.txt` has no `/native` link; a
  page's `.md` holds both headings.

In `apps/registry-editor-docs-zone-e2e`: each editor page's React Native tab, and the redirect of its old native
URL.

In `apps/native-preview-e2e`: each case of the native zone's `native-component-demos.spec.ts`, which drives a
demo through the docs page's frame, rewritten to open the export with `?demo=<name>-demo` on both engines. The
zone's other suites (`hydration`, `phone-width`, `style-picker`, `not-found`, `cross-zone-links`,
`native-icons-page`) test the zone's own pages and go with it; `platform-switch.spec.ts` and
`cross-zone-links.spec.ts` in registry-ui-e2e lose their native cases.

## Left to the builder

- The order of the moves. The zone and the package are deleted last, after the content and the e2e cases have moved
  and their suites pass.
- Where each native page's prose sits inside its web page's tabs, as long as no sentence is dropped. A paragraph
  that only restates the web tab's, such as a shared description, is written once outside the tabs.
- The web demo of each of the 68 native-only pages, and whether those pages appear as their own group in the
  components list or sorted among the web items.
- The asset-count check's form: a second script beside `check-asset-sizes.sh`, or the same script with a count.
- Whether the native editor pages' engine tabs nest inside the React Native tab or the React Native tab holds two
  sections per engine, as long as `engine` in the URL selects one.

## Decided after review

1. **The React tab of the 65 upstream ports (owner, 2026-12-05).** Each gets a React tab holding
   `pnpm dlx shadcn@latest add <name>` and a link to the item's page on ui.shadcn.com, and no further React
   content. A reader then sees that the picture is installable on the web, from shadcn, without the site restating
   shadcn's docs. `text`, `icon` and `theme` keep the React Native tab alone.
2. **The default style (owner, 2026-12-05).** One default for the page, `nova`, so a link with no `?style=` shows
   the same style in both tabs. A native app that installed `nativewind-vega` from a URL without `?style=` is not
   affected, since its `components.json` names its style.
3. **The editor zone's handler size (writer's call).** If merging the three native editor pages takes the editor
   zone's handler past the 56 MiB check, their heavy parts load lazily as 59cb50c0 did for the web editor pages.
   The pages are not split out and do not move to registry-ui.
4. **A `/native` path the table does not name (writer's call).** After the table's rules, a catch-all 301 sends any
   other `/native/components/:engine/:name` or `/native/:rest*` to `/docs/components/base?platform=react-native`,
   keeping `engine` where the path had one, so no public native link answers 404.
5. **"Differences from the web" on native-only pages (writer's call).** Kept, retitled "Differences from upstream",
   since those pages compare the native item with shadcn's web primitive. No sentence is dropped.
6. **Rollback after the cutover (writer's call).** Redeploying the deleted native worker from the last commit that
   held the zone restores `/native*`. The cutover's step 3 runs only with the owner's go-ahead at deploy time.
