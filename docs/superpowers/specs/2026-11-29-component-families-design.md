# Component families

Decided 2026-11-29 with the owner, after a repo-wide audit of the components against the house rules for writing
and naming a component (`.superpowers/sdd/2026-11-28-native-editors/component-audit/`). Runs before Task A2 of the
native editors plan, because that plan's chrome takes these families' names.

## Why

A host has to place an editor's toolbar in its own header to make it sticky, and cannot: the email, SMS, math and
Mermaid editors, the unsaved-changes toolbar and the tab bar draw their chrome, or their placement, inside one
component. The audit found the same shape across the repo, along with parts with no `data-slot`, files named for a
part, names that do not open with their root, class strings in module constants, and fields with no label.

The docs site is built from components only the site can use. The owner wants zui to ship them, so another
product can write its docs from the registry as the site does.

## Goals

1. Every component the registry ships, web and native, is a family: one file named for its root, parts named
   `<Root><Slot>`, plain `function` declarations, one `export { }` at the foot.
2. A family whose parts a host may place apart exports them, and its root shares its state with them through
   context. A root given no children draws today's arrangement, so every caller that passes none is unchanged.
3. Content a reader sees arrives as children or parts, never as a string or an array prop. An `aria-label`, an
   input's `placeholder` and a `messages` object of UI words stay props.
4. No recipe carries placement (`fixed`, `sticky`, insets, outer margins, `flex-1`); the host's wrapper does.
   No class string sits in a module constant; a class string with variants is a recipe.
5. Every web part carries `data-slot`: the root `"<root>"`, each part `"<root>-<part>"`. State between parts
   travels on `data-*` attributes, not props.
6. The skill's accessibility rules hold: a `<label>` per field, a name on every `nav`, `search`, `aside`,
   toolbar and group, and a widget role only with its keyboard handling.
7. The docs site's building blocks are registry items, and the site is composed from them.
8. Native is the web split 1:1: the same file names, roots and parts, each changed in the same change as its web
   twin. React Native views take no `data-*`, so native parts carry no `data-slot`.

## Non-goals

- The vendored upstream primitives (`base-ui/ui/`, native `registry/ui/`) and the generated lucide icons. They
  are the standard the rules come from, and stay as the CLI or generator wrote them.
- New features. A part that does not exist today is added only where a host has to place it apart.

## Anti-goals

- A caller that passes no children seeing anything different, except where the audit names a defect.
- Two names for one component. Nothing is installed from the registry yet, so names and paths change outright
  with no alias.

## Approaches

1. **Family per root, default arrangement when childless (picked).** The root owns state and context; parts read
   it. Hosts that want another arrangement compose the parts.
2. A `toolbarContainer`-style element prop that portals a part elsewhere. Rejected by the owner: it is a prop
   standing in for a part, and it covers the toolbar only.
3. Separate unconnected components that the host wires through an `editor` prop. Rejected: the host threads state
   by hand, as `document-editor-demo.tsx` does today.

## Design

### Editor families

| Root (file)                                                         | Parts                                                                            |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `DocumentEditor` (was `Editor`)                                     | `…Content`, `…Toolbar`, `…BubbleMenu`, `…SlashMenu`, `…BlockMenu`                |
| `DocumentViewer` (was `Viewer`; `ViewerLive` folds into it)         | none                                                                             |
| `EmailEditor`                                                       | `…Toolbar`, `…Tabs`, `…Content`, `…Preview`, `…Footer`                           |
| `EmailPreview`                                                      | `…Header`, `…Subject`, `…Sender`, `…Preheader`, `…Frame`                         |
| `SmsEditor`                                                         | `…Toolbar`, `…Content`, `…Footer`, `…Meter`                                      |
| `MathEditor` (`math-editor.tsx`)                                    | `…Toolbar`, `…Palette`, `…Source`, `…Preview`                                    |
| `MathViewer` (was `FormulaViewer`)                                  | none                                                                             |
| `MermaidEditor` (`mermaid-editor.tsx`)                              | `…Toolbar`, `…Source`, `…Preview`                                                |
| `MermaidViewer` (was `DiagramViewer`); `DiagramCanvas` its own file | `DiagramCanvasZoomButton` kept private                                           |
| `ChatInput`                                                         | `…Content`, `…Actions`, `…Send`                                                  |
| `ChatMessageContent` (was `ChatMessageView`)                        | none                                                                             |
| `EditorToolbar`                                                     | `…Item`, `…Group`, `…Separator`, `…Trigger` (was `EditorToolbarComboboxTrigger`) |
| `EditorMenu` (new; the slash, trigger and presets rows share it)    | `…List`, `…Item`, `…Empty`                                                       |
| `EditorPresetsPanel`                                                | `…Header`, `…Search`, `…List`, `…Item`                                           |
| `BlockToolbar`                                                      | `…Align` (was `AlignControl`), `…Width` (was `WidthToggle`)                      |

`CodeEditor` is already a family. The rest of the editor tree takes the mechanical fixes: names opening with the
root, `data-slot`, one export block, no class constants, the three copies of the document root class and the
`px-12` gutter written once, `RectPopover` built on `PopoverContent`, and no class deleting `CodeMirrorPane`'s
border.

`chrome: 'web' | 'host'` from Task A1 stays: in host mode the root draws no web chrome parts, whatever children
it is given.

### Registry components

- `UnsavedChangesToolbar` and `TabBar` lose `side` and every placement class; the host's wrapper places them.
  `TabBar`'s parts style from the root's and item's `data-*` instead of context, and its shadows take the scale.
- `AiProviderPicker` composes `AiProviderCard` children; its sample entries move to the demo.
  `EmojiPicker`'s frequent section becomes `EmojiPickerFrequent`, and its search gets a `<label>`.
- `FloatingToolbar` gets arrow-key handling; `ResizeHandle` a name.
- Overrides of a recipe by class go: `DataTableColumnHeader`'s margin, `ReasoningCollapsible`'s `justify-start`,
  `ModelList`'s `flex-1` and its reach into other families' slots.
- Folders follow the kind table: `ReasoningCollapsible` to `feedback/`, `ChatSuggestionItem` and
  `CollapsibleCard` to `general/`.
- `BrandMark` and `AiProviderIcon` take a file each on native, as on the web. Native's seven class tables become
  recipes.

### Docs blocks in the registry

The generic parts of `packages/ui/src/site` and of the three docs packages become registry items under `components/`, each a family, with demos
and docs pages like any item:

| Family                                    | Parts                                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `Article`                                 | `…Header`, `…Title`, `…Description`, `…Actions`, `…Body`, `…Footer`                |
| `MarkerTableOfContents`                   | `…Item`; it renders its own named `nav`                                            |
| `TextPager`, `IconPager` (two components) | `…Previous`, `…Next`                                                               |
| `GroupedSidebar`                          | `…Section`, `…Item`                                                                |
| `SearchDialog`                            | `…Trigger`, `…Content`, `…Results`; results come from the host, it fetches nothing |
| `ThreeColumnLayout`                       | `…Sidebar`, `…Main`, `…Aside`                                                      |
| `SplitHeader`                             | `…Brand`, `…Label`, `…Nav`, `…Actions`                                             |
| `CenteredFooter`                          | children only                                                                      |
| `LinkNav`, `NavSheet`                     | `…Item`; `NavSheet` `…Trigger`, `…Content`                                         |
| `ThemeToggle`                             | none                                                                               |
| `LinkTabs` (`LinkSwitch` folds into it)   | `…Item`                                                                            |
| `DevicePreview`                           | `…Stage`, `…Toolbar`, `…Item`, `…Code`                                             |
| `ShadcnCliTabs`                           | as today                                                                           |

They take plain shapes (`{ name, url }`, a heading list) instead of fumadocs' types, and reach links and the router
through the host provider, so a docs site on any framework can use them. What only the zui site draws stays in
`src/site`, composed from them: the style picker, the platform switch, the registry example and its styled source,
the icon gallery, the home page's grid and shader, the logo, and the page style.

The docs blocks are web items. A docs site is a web page, so they have no native twin.

### Demos

Every helper in a demo file opens with the demo's name (`SidebarDemoNavUser`, `ChartDemoArea`). A demo holds no
`cn-*` slot; the layout demo's block takes its radius from a registry part instead.

## Calls made by the writer (2026-11-29, after the builder check)

Open to the owner's review.

1. **A root is an element.** It draws its own element with its `data-slot` and wraps whatever children it is given,
   so a host that wants a sticky toolbar puts its header inside the root. With `chrome: 'host'`, a web chrome part
   renders nothing wherever it is placed, because the native side draws that chrome.
2. **Scope.** Every row of the mechanical scan outside the vendored folders, and every finding this document names.
   An audit finding marked uncertain and not named here stays as it is: `NumberField`'s `displayText`,
   `PasswordStrength`'s `valueText`, `FrontmatterForm`'s `errors`, the password toggle out of the tab order,
   `next-themes`.
3. **Data is a prop, copy is a child.** Data the app already holds, such as a page tree, a heading list or an
   email's rendered subject, arrives as a prop, and a root given no children maps it into its parts. Words an
   author writes for the reader arrive as children.
4. **The docs blocks follow the styles** as every item does: a class that differs between styles is a `cn-*` slot
   in the eight sheets, and the visual suite captures them in every style.
5. **The host provider ships as a registry item** that the docs blocks depend on, so an installed block resolves
   its links and router.
6. **The three docs packages are in scope.** `ui-docs-web`, `editor-docs-web` and `native-ui-docs-web` take the
   same fixes. Their generic parts join the docs blocks: `ShadcnCliTabs` (with `init-command` folded in), the
   copy-page button as `ArticleActions`' part, and `native-docs-sidebar` folded into `GroupedSidebar`. What names
   zui's own registries (engine switcher, base switcher, components list, `components.json` blocks, native
   preview and QR) stays in its package.
7. **Native editors.** This work creates no native editor; Task A2 and later build them under these families'
   names. Native `TabBar` and `UnsavedChangesToolbar` lose their placement wrapper with `side`, its `testID`
   included.

## Forms of one role (approved by the owner 2026-11-30)

The site will ship many forms of one role, all drawn by the chosen style. `writing-a-component` and its
`shipping-several-forms-of-one-role.md` (agent-plugins `fd072379`) govern. Where this section and an earlier name in
this document differ, this section holds.

- **Names.** What tells a form apart (structure, behaviour, motion) opens the name, then the role:
  `AnimatedThemeToggle`. Never a place of use, never a word a style decides, never a prop that picks a structure.
  No alias; a native twin changes in the same task; this adds no new form.

| Was                    | Is                                                                               | Native twin |
| ---------------------- | -------------------------------------------------------------------------------- | ----------- |
| `SiteHeader`           | `SplitHeader`                                                                    | no          |
| `SiteFooter`           | `CenteredFooter`                                                                 | no          |
| `DocsArticle`          | `Article`                                                                        | no          |
| `DocsToc`              | `MarkerTableOfContents`                                                          | no          |
| `DocsPager`            | `TextPager` and `IconPager`, its `variant` gone                                  | no          |
| `DocsSidebar`          | `GroupedSidebar`                                                                 | no          |
| `DocsSearch`           | `SearchDialog`                                                                   | no          |
| `DocsLayout`           | `ThreeColumnLayout`                                                              | no          |
| `MobileNav`, `MainNav` | `NavSheet`, `LinkNav`                                                            | no          |
| `InstallCommand`       | `ShadcnCliTabs`                                                                  | no          |
| `ModeSwitcher`         | `ThemeToggle`                                                                    | no          |
| `ComponentPreview`     | `DevicePreview`                                                                  | no          |
| `CodeEditor`           | `MultiFileCodeEditor`                                                            | no          |
| `EditorTab`            | `ClosableTab`                                                                    | yes         |
| `AiProviderPicker`     | `ResponsiveGrid`                                                                 | yes         |
| `AiProviderCard`       | `PressableCard`                                                                  | yes         |
| `ResizeHandle`         | `WidthHandle`                                                                    | yes         |
| `PasswordStrength`     | `PasswordStrengthCard`                                                           | yes         |
| `ModelList`            | `ScrollableList`; its skeleton and remove button leave the family for the caller | yes         |
| `ModelInfoCard`        | `DetailCard`                                                                     | yes         |
| `FrontmatterForm`      | `RecordFieldGroup`                                                               | yes         |
| `CodeInput`            | `OneTimeCodeInput`                                                               | yes         |

- **Kept:** `FloatingToolbar`, `EditorMenu`, `StatusIndicator`, `NumberField`, `Panel*`, the editors that draw a domain.
- **Looks.** Each class a style could draw otherwise (border, radius, shadow, blur, fill opacity, height, padding, type
  step) that the element fixes today moves to a `cn-*` slot in all eight sheets, with today's value in each: no drawing
  changes. `TabBar` loses `surface` and `shape`; its one look is the style's.
- **Roles.** Each component item carries its role as the second `categories` entry, from one list a spec holds it to.
  The components lists and the docs pages group siblings by it, on the web and on native.
- **Header label.** What gives way on a narrow phone is `SplitHeaderLabel`, so every host gets it.

## Testing

Each family keeps its behaviour specs, moved with it and renamed. New parts are proved by a spec that composes
them in a host's own arrangement (a sticky header holding the toolbar) and uses them by real input. Appearance
is the visual suite's: references move with renamed demos, and a change that alters a drawing reviews its diff.
The audit's mechanical scan becomes a spec under `src/build/` that fails on a name not opening with its root, an
`export function`, a component missing `data-slot`, and a class string in a module constant.

## Left to the builder

- How each root's context is split, and which parts stay private.
- The exact props each docs block takes, within plain shapes and children for content.
- The order of the work, provided the editor families land before native Task A2.
