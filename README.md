<p align="center">
  <a href="https://ui.zeroxsolutions.com">
    <img src="apps/registry-ui/src/app/icon.svg" alt="ZUI" width="96" height="96">
  </a>
</p>

<h1 align="center">ZUI</h1>

<p align="center">
  Composed React and React Native components for shadcn. Copy them in, own the source.
</p>

<p align="center">
  <a href="https://github.com/zeroxsolutions/ui/actions/workflows/ci.yml"><img src="https://github.com/zeroxsolutions/ui/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="https://www.npmjs.com/package/@zeroxsolutions/icons"><img src="https://img.shields.io/npm/v/@zeroxsolutions/icons?label=icons" alt="@zeroxsolutions/icons on npm"></a>
  <a href="https://www.npmjs.com/package/@zeroxsolutions/fluent-emoji"><img src="https://img.shields.io/npm/v/@zeroxsolutions/fluent-emoji?label=fluent-emoji" alt="@zeroxsolutions/fluent-emoji on npm"></a>
  <a href="https://www.npmjs.com/package/@zeroxsolutions/editor-core"><img src="https://img.shields.io/npm/v/@zeroxsolutions/editor-core?label=editor-core" alt="@zeroxsolutions/editor-core on npm"></a>
</p>

<p align="center">
  <a href="https://ui.zeroxsolutions.com/docs"><strong>Documentation</strong></a> -
  <a href="https://ui.zeroxsolutions.com/docs/installation">Installation</a> -
  <a href="https://ui.zeroxsolutions.com/r/styles/base-nova/registry.json">Registry index</a>
</p>

## About

zui: a [shadcn](https://ui.shadcn.com) registry of composed React and React Native components, and the npm
packages they build on. The React components are built on [Base UI](https://base-ui.com) primitives and
published under every shadcn `base-` style. The React Native components are published for NativeWind and
Uniwind under the same styles, as `nativewind-` and `uniwind-` styles. The shadcn CLI writes either kind into
your app as source you own. Each component's docs page has a React and a React Native tab where both exist.

## Install a component

The app needs a `components.json` on a Base UI style. Create one with:

```bash
pnpm dlx shadcn@latest init --base base --preset nova
```

Name the registry in its `components.json`:

```json
{
  "registries": {
    "@zui": "https://ui.zeroxsolutions.com/r/styles/{style}/{name}.json"
  }
}
```

Then add any item:

```bash
pnpm dlx shadcn@latest add @zui/status-indicator
```

In a React Native app, set `components.json`'s `style` to `nativewind-nova` or `uniwind-nova` (or another
style after the engine prefix) and name the same `@zui` registry; the docs page's React Native tab prints the
whole file for each engine.

The CLI writes the item's files under your `components.json` aliases, and pulls in every shadcn
primitive and registry item it composes. The items name those folders through target placeholders such as
`@components/`, which shadcn reads from 4.7.0; an older CLI writes a folder named `@components` instead. The full index is
[`/r/styles/base-nova/registry.json`](https://ui.zeroxsolutions.com/r/styles/base-nova/registry.json); each item's page in the docs
shows its preview, its source and its API.

## Packages

| Package                                                 | What it is                                                                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [`@zeroxsolutions/icons`](packages/icons)               | Inline-SVG React icons: brand marks and file-type icons, one import path per icon                                                      |
| [`@zeroxsolutions/fluent-emoji`](packages/fluent-emoji) | Microsoft Fluent Emoji as a React component, with the Unicode catalog and self-hosted artwork                                          |
| [`@zeroxsolutions/editor-core`](packages/editor-core)   | A headless, block-based rich-text editing engine with no React dependency, its message templates and its email and SMS editor profiles |

```bash
pnpm add @zeroxsolutions/icons
```

Each package's README covers its API.

## Repository layout

| Path                                | Contents                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `apps/registry-ui`                  | The Next.js site that serves the docs and the web and native registries' items               |
| `apps/registry-editor-docs-zone`    | The Next.js site, on its own worker under the same host, that serves `/docs/editor`          |
| `apps/native-preview`, `-uniwind`   | Expo apps that draw the native items' demos, exported for web and used only by the e2e suite |
| `apps/*-e2e`                        | Playwright tests against the built sites and the native preview                              |
| `packages/ui`, `packages/native-ui` | The web and the React Native items, and the builds that publish their registries             |
| `packages/*`                        | The npm packages above, the docs content, and the upstream shadcn snapshot                   |
| `iac/`                              | Terraform for the bucket that serves the emoji artwork                                       |

## Development

Requires Node.js and pnpm 10.

```bash
pnpm install
pnpm nx run-many -t lint typecheck test build      # the gate CI runs
pnpm nx run-many -t wrangler:dev -p @zeroxsolutions/registry-ui   # the site on the Workers runtime, port 8787
pnpm nx e2e @zeroxsolutions/registry-ui-e2e
```

Tasks run through [Nx](https://nx.dev); `pnpm nx show project <name>` lists a project's targets.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for how issues and
commits are written.
