# AGENTS.md

The house design system: a shadcn registry of composed components, and the UI packages the org's
frontends install. The registry site is two zones on one host, each its own worker: the web zone serves
the docs, with a React and a React Native tab where a component has both, and the items' JSON of both
platforms, and the editor zone serves the editor docs.

## Workspace

- `apps/registry-ui` (+ `registry-ui-e2e`) - the web zone: the Next.js site on a Cloudflare worker that
  answers every path the editor zone does not claim, the web and the native items' JSON, `/docs` but for
  `/docs/editor`, and the sitemap index and `llms.txt` that link the editor zone's own.
- `apps/registry-editor-docs-zone` (+ `registry-editor-docs-zone-e2e`) - the editor zone: the Next.js
  site on its own worker that serves `/docs/editor`, `/docs/editor/*` and the editor pages' share images
  and Markdown, with its assets under `/editor-static`.
- `apps/native-preview` (+ `native-preview-e2e`) (`@zeroxsolutions/native-preview`) - the Expo app that
  draws the native items' demos: exported for web into its own `dist/web`, which `serve-static` serves on
  port 8790 for the e2e suite. It publishes no EAS update and the docs show no QR, because the stores'
  Expo Go opens SDK 58 only and the app is on SDK 56.
- `apps/native-preview-uniwind` (`@zeroxsolutions/native-preview-uniwind`) - the same demos drawn under
  Uniwind: exported for web into its own `dist/web`, served beside the NativeWind app's on port 8790, and,
  like it, published as no EAS update.
- `packages/editor-core` (`@zeroxsolutions/editor-core`) - editor primitives.
- `packages/fluent-emoji` (`@zeroxsolutions/fluent-emoji`) - Fluent emoji components, and the artwork
  they load from a public bucket.
- `packages/icons` (`@zeroxsolutions/icons`) - the org's icon set.
- `packages/ui` (`@zeroxsolutions/ui`) - the web items' source, `registry.json`, and the build that
  publishes them as the `base-*` registries the web zone serves.
- `packages/ui-docs-web` (`@zeroxsolutions/ui-docs-web`) - the docs' content, both tabs, the pages of
  `/`, `/docs`, `/blocks` and `/view`, and their route units; the web zone renders the pages.
- `packages/editor-docs-web` (`@zeroxsolutions/editor-docs-web`) - the editor docs' content, and the route
  units of `/docs/editor`; the editor zone renders the pages.
- `packages/native-ui` (`@zeroxsolutions/native-ui`) - the React Native items and the build that
  publishes them as the `nativewind-*` and `uniwind-*` registries the web zone serves.
- `iac/` - Terraform, outside the nx graph: the one R2 bucket that serves the emoji artwork.
