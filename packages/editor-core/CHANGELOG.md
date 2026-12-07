## 0.2.1 (2026-12-07)

### 🩹 Fixes

- **editor-core:** inline postcss so the email renderer loads in workerd ([#157](https://github.com/zeroxsolutions/ui/pull/157))

### ❤️ Thank You

- Lương Văn Tú @luongvantuit

## 0.2.0 (2026-12-06)

### 🚀 Features

- **editor-core:** move a block up or down ([cd4e269a](https://github.com/zeroxsolutions/ui/commit/cd4e269a))
- **editor-core:** undo and redo as commands ([145f5fa6](https://github.com/zeroxsolutions/ui/commit/145f5fa6))
- **editor-core:** name the media a trigger menu row sets its icon on ([16dab4ba](https://github.com/zeroxsolutions/ui/commit/16dab4ba))
- **editor-core:** block layout attributes, colour marks and commands ([b42de110](https://github.com/zeroxsolutions/ui/commit/b42de110))
- ⚠️ **editor-core:** carry layout and colour between document and email ([57a0716b](https://github.com/zeroxsolutions/ui/commit/57a0716b))
- **editor-core:** draw sections, widths and colours in email ([8e74c5e8](https://github.com/zeroxsolutions/ui/commit/8e74c5e8))
- **editor-core:** colour markers in inline markup ([02441a3f](https://github.com/zeroxsolutions/ui/commit/02441a3f))
- ⚠️ **editor-core:** section, space before and widths on the email wire ([5419b49e](https://github.com/zeroxsolutions/ui/commit/5419b49e))
- **editor-core:** a token layout model for every block ([3296801b](https://github.com/zeroxsolutions/ui/commit/3296801b))
- **ui:** upload store and controls for the editors' blocks ([4e01d5cb](https://github.com/zeroxsolutions/ui/commit/4e01d5cb))
- **editor-core:** let the legal footer centre its lines ([5fd95034](https://github.com/zeroxsolutions/ui/commit/5fd95034))
- **ui:** insert block presets by command, slash and drop ([4d84172f](https://github.com/zeroxsolutions/ui/commit/4d84172f))
- **editor-core:** define block presets ([3a630588](https://github.com/zeroxsolutions/ui/commit/3a630588))
- **editor-core:** export the library blocks' sizes and leadingToken ([82c496b7](https://github.com/zeroxsolutions/ui/commit/82c496b7))
- **editor-core:** let a mail layout's regions hold the legal footer ([fb2a4b35](https://github.com/zeroxsolutions/ui/commit/fb2a4b35))
- ⚠️ **editor-core:** add spacer, social links, hero, card and footer ([cd5a0fe6](https://github.com/zeroxsolutions/ui/commit/cd5a0fe6))
- ⚠️ **editor-core:** add email heading, quote, image and table blocks ([419c98de](https://github.com/zeroxsolutions/ui/commit/419c98de))
- ⚠️ **editor-core:** share the button and columns nodes with documents ([ab504430](https://github.com/zeroxsolutions/ui/commit/ab504430))
- **editor-core:** add the bookmark, file, media and contents blocks ([0476ddc9](https://github.com/zeroxsolutions/ui/commit/0476ddc9))
- **editor-core:** declare a block once for both editors ([d02b256b](https://github.com/zeroxsolutions/ui/commit/d02b256b))
- ⚠️ **editor-core:** add items and required fields to email blocks ([0e33b70d](https://github.com/zeroxsolutions/ui/commit/0e33b70d))
- **ui:** add an email block from its definition ([f13d79eb](https://github.com/zeroxsolutions/ui/commit/f13d79eb))
- **editor-core:** define an email block once for renderer and editor ([de87a25d](https://github.com/zeroxsolutions/ui/commit/de87a25d))
- ⚠️ **editor-core:** warn of CSS that common mail clients drop ([36b30fec](https://github.com/zeroxsolutions/ui/commit/36b30fec))
- ⚠️ **editor-core:** draw the default email from primitives and CSS ([87f95391](https://github.com/zeroxsolutions/ui/commit/87f95391))
- **editor-core:** style the default email from one base sheet ([a15ee7c9](https://github.com/zeroxsolutions/ui/commit/a15ee7c9))
- **editor-core:** draw an email from primitives ([88d544f9](https://github.com/zeroxsolutions/ui/commit/88d544f9))
- **editor-core:** parse and inline a product's email CSS ([060a7b32](https://github.com/zeroxsolutions/ui/commit/060a7b32))
- **editor-core:** paint an email with a dark palette in dark mode ([681b0d91](https://github.com/zeroxsolutions/ui/commit/681b0d91))
- **editor-core:** one href rule for validate and the link popover ([1ee88290](https://github.com/zeroxsolutions/ui/commit/1ee88290))
- ⚠️ **editor-core:** let a link hold any text with variables ([ea6de498](https://github.com/zeroxsolutions/ui/commit/ea6de498))
- **ui:** open the block menu from the document editor's grip ([c2a292a5](https://github.com/zeroxsolutions/ui/commit/c2a292a5))
- **editor-core:** read email blocks into the document's own nodes ([fa517099](https://github.com/zeroxsolutions/ui/commit/fa517099))

### 🩹 Fixes

- **editor-core:** let a block put back in its own slot pass the lock ([bf9cc767](https://github.com/zeroxsolutions/ui/commit/bf9cc767))
- **editor-core:** refuse moving a list item in locked structure ([27f400a9](https://github.com/zeroxsolutions/ui/commit/27f400a9))
- **editor-core:** ask only the filters whether a block can move ([cd281a43](https://github.com/zeroxsolutions/ui/commit/cd281a43))
- **editor-core:** take the focus on undo and redo ([6130a751](https://github.com/zeroxsolutions/ui/commit/6130a751))
- **editor-core:** answer false to toggleMark's can for a missing mark ([ef06e977](https://github.com/zeroxsolutions/ui/commit/ef06e977))
- **ui:** announce the slash and trigger menus' highlighted option ([b7aee17e](https://github.com/zeroxsolutions/ui/commit/b7aee17e))
- **editor-core:** end a trigger query at a line break ([1dbc67b4](https://github.com/zeroxsolutions/ui/commit/1dbc67b4))
- **ui:** select a small image on a tap, give the focus back at once ([c4f1019c](https://github.com/zeroxsolutions/ui/commit/c4f1019c))
- **ui:** lay out no locked email block, draw stored pixel widths ([73307874](https://github.com/zeroxsolutions/ui/commit/73307874))
- ⚠️ **editor-core:** keep stored email image widths, draw at the width ([0b139165](https://github.com/zeroxsolutions/ui/commit/0b139165))
- **editor-core:** refuse table widths the email would not draw ([20bc0598](https://github.com/zeroxsolutions/ui/commit/20bc0598))
- **editor-core:** read an unpaired colour marker as literal text ([31c6706e](https://github.com/zeroxsolutions/ui/commit/31c6706e))
- **editor-core:** read the email's default hues at AA on their surface ([70246ed9](https://github.com/zeroxsolutions/ui/commit/70246ed9))
- **editor-core:** keep host locks, lane bounds and nested sections ([90e7857c](https://github.com/zeroxsolutions/ui/commit/90e7857c))
- **editor-core:** read a pasted table's pixel widths as fractions ([b28bcd90](https://github.com/zeroxsolutions/ui/commit/b28bcd90))
- **editor-core:** keep a section at the top of a document ([1fa8f61c](https://github.com/zeroxsolutions/ui/commit/1fa8f61c))
- **editor-core:** key the blocks a section holds ([53995426](https://github.com/zeroxsolutions/ui/commit/53995426))
- **editor-core:** keep a line's own attributes when its block turns ([83a296f9](https://github.com/zeroxsolutions/ui/commit/83a296f9))
- **ui:** put back what a pasted file replaced when its upload ends ([72daa7e2](https://github.com/zeroxsolutions/ui/commit/72daa7e2))
- **editor-core:** keep an inline node's id in any preset body ([6220fe13](https://github.com/zeroxsolutions/ui/commit/6220fe13))
- **ui:** settle what the review found in the email block views ([933215d3](https://github.com/zeroxsolutions/ui/commit/933215d3))
- **editor-core:** escape a split number and read a BOM file's links ([0965ced4](https://github.com/zeroxsolutions/ui/commit/0965ced4))
- **editor-core:** close the Markdown escaping gaps the review found ([2fb69877](https://github.com/zeroxsolutions/ui/commit/2fb69877))
- **editor-core:** keep a block's links as a document keeps them ([1caf676b](https://github.com/zeroxsolutions/ui/commit/1caf676b))
- **editor-core:** escape text in the Markdown export ([e77dfbb0](https://github.com/zeroxsolutions/ui/commit/e77dfbb0))
- ⚠️ **editor-core:** reserve the current document node names ([88468c8f](https://github.com/zeroxsolutions/ui/commit/88468c8f))
- **editor-core:** keep a hero and a card out of a lane everywhere ([6a123bde](https://github.com/zeroxsolutions/ui/commit/6a123bde))
- ⚠️ **editor-core:** keep library email blocks whole and in their place ([e49416ec](https://github.com/zeroxsolutions/ui/commit/e49416ec))
- **editor-core:** round a card's image to its frame's top corners ([373e9e4b](https://github.com/zeroxsolutions/ui/commit/373e9e4b))
- ⚠️ **editor-core:** keep a table cell to a line and an image in the card ([bc23da22](https://github.com/zeroxsolutions/ui/commit/bc23da22))
- ⚠️ **editor-core:** keep email content blocks whole through the editor ([b9d126a5](https://github.com/zeroxsolutions/ui/commit/b9d126a5))
- **editor-core:** list headings at the level they are drawn at ([63fe09e8](https://github.com/zeroxsolutions/ui/commit/63fe09e8))
- **editor-core:** end a block's markup in text, a url as a whole value ([6efd0e89](https://github.com/zeroxsolutions/ui/commit/6efd0e89))
- **editor-core:** take a block value only where markup allows it ([3e0cb8d5](https://github.com/zeroxsolutions/ui/commit/3e0cb8d5))
- **editor-core:** keep defined blocks' values inert and checks agreed ([c7c25dac](https://github.com/zeroxsolutions/ui/commit/c7c25dac))
- **editor-core:** escape text in a document's HTML export ([96046c1b](https://github.com/zeroxsolutions/ui/commit/96046c1b))
- ⚠️ **editor-core:** place tagged raw values by reading the tags ([a370fc56](https://github.com/zeroxsolutions/ui/commit/a370fc56))
- **editor-core:** keep uncomputed query rules over query classes ([f5d9f9d1](https://github.com/zeroxsolutions/ui/commit/f5d9f9d1))
- ⚠️ **editor-core:** refuse unsafe tagged raw values, read text filled ([888a106a](https://github.com/zeroxsolutions/ui/commit/888a106a))
- ⚠️ **editor-core:** write one fixed-weight query class per element ([b0748fda](https://github.com/zeroxsolutions/ui/commit/b0748fda))
- ⚠️ **editor-core:** report attributes the write check refuses ([bb2dcac8](https://github.com/zeroxsolutions/ui/commit/bb2dcac8))
- ⚠️ **editor-core:** fill a tagged raw's text and read entities back ([924397b6](https://github.com/zeroxsolutions/ui/commit/924397b6))
- ⚠️ **editor-core:** cascade product queries together and over the base ([85d9418b](https://github.com/zeroxsolutions/ui/commit/85d9418b))
- **editor-core:** report content the write check refuses, never throw ([0765c1e1](https://github.com/zeroxsolutions/ui/commit/0765c1e1))
- ⚠️ **editor-core:** compute a product's query styles per element ([7228d813](https://github.com/zeroxsolutions/ui/commit/7228d813))
- **editor-core:** redraw query variables as the inline cascade picked ([12e3a32c](https://github.com/zeroxsolutions/ui/commit/12e3a32c))
- ⚠️ **editor-core:** check a product block's fields as the renderer does ([e11861c9](https://github.com/zeroxsolutions/ui/commit/e11861c9))
- **editor-core:** keep a product's CSS from beating the dark rules ([a7564f18](https://github.com/zeroxsolutions/ui/commit/a7564f18))
- **editor-core:** keep a product block's lanes and links in bounds ([cd84f275](https://github.com/zeroxsolutions/ui/commit/cd84f275))
- **editor-core:** read CSS cycles and mail-hostile values as browsers do ([99b8f0a6](https://github.com/zeroxsolutions/ui/commit/99b8f0a6))
- **editor-core:** read Tailwind's classes and keep CSS fallbacks ([1300b612](https://github.com/zeroxsolutions/ui/commit/1300b612))
- **editor-core:** move the caret to the line's edge on Home and End ([94612cd3](https://github.com/zeroxsolutions/ui/commit/94612cd3))
- **editor-core:** draw the email callout as the document's callout ([e907cc00](https://github.com/zeroxsolutions/ui/commit/e907cc00))
- **ui:** draw the email preview as one surface ([954bd09b](https://github.com/zeroxsolutions/ui/commit/954bd09b))
- **ui:** move code variables to the email item, reach a focused pane ([d8a15ae6](https://github.com/zeroxsolutions/ui/commit/d8a15ae6))
- **ui:** pick a grip block only when the selection took ([a6d880d3](https://github.com/zeroxsolutions/ui/commit/a6d880d3))
- **ui:** act on the whole table from its grip menu ([553b28b5](https://github.com/zeroxsolutions/ui/commit/553b28b5))
- **ui:** keep a nested quote's grip on the quote ([f05e1536](https://github.com/zeroxsolutions/ui/commit/f05e1536))
- **editor-core:** report one problem per href, let links be localized ([281e6fcf](https://github.com/zeroxsolutions/ui/commit/281e6fcf))
- **ui:** keep the grip menu on the block inside a lane or cell ([c5b2e5d7](https://github.com/zeroxsolutions/ui/commit/c5b2e5d7))
- **editor-core:** keep inline ids, act on the list item a grip drags ([e8a32827](https://github.com/zeroxsolutions/ui/commit/e8a32827))
- **ui:** finish the email block menu on the document frame ([42a50cbc](https://github.com/zeroxsolutions/ui/commit/42a50cbc))
- **ui:** finish the grip block menu ([d1f98ebb](https://github.com/zeroxsolutions/ui/commit/d1f98ebb))

### 💅 Refactors

- **editor-core:** delete the trigger token's menuMediaClassName ([a16914f3](https://github.com/zeroxsolutions/ui/commit/a16914f3))
- ⚠️ **ui:** compose the chat input as a family ([55a472c0](https://github.com/zeroxsolutions/ui/commit/55a472c0))
- ⚠️ **ui:** compose the math and Mermaid editors as families ([d6aeee63](https://github.com/zeroxsolutions/ui/commit/d6aeee63))
- ⚠️ **editor-core:** rename the renderer's defineBlock ([c3db0ff0](https://github.com/zeroxsolutions/ui/commit/c3db0ff0))
- ⚠️ **editor-core:** drop the email profile's unread exports ([4e7ac424](https://github.com/zeroxsolutions/ui/commit/4e7ac424))
- **ui:** compose the email kit from the document's features ([af8efe5c](https://github.com/zeroxsolutions/ui/commit/af8efe5c))

### ⚠️ Breaking Changes

- **ui:** compose the chat input as a family ([55a472c0](https://github.com/zeroxsolutions/ui/commit/55a472c0))
  ChatInput requires `label`. Its root's data-slot is
  `chat-input` and its line's `chat-input-content`, which were `input-group`
  and `input-group-control`. ChatMessageView is ChatMessageContent in
  chat-message-content.tsx, and ChatMessageViewProps is
  ChatMessageContentProps.
- **ui:** compose the math and Mermaid editors as families ([d6aeee63](https://github.com/zeroxsolutions/ui/commit/d6aeee63))
  `editor/math/react/editor.tsx` is `math-editor.tsx`
  (MathEditor, MathEditorToolbar, MathEditorPalette, MathEditorSource,
  MathEditorPreview); `toolbar.tsx` is gone (MathToolbar removed);
  `palette.tsx` is `math-palette.tsx`; `preview.tsx` is `math-preview.tsx`,
  where FormulaRender and FormulaPreview become MathPreview; `viewer.tsx` is
  `math-viewer.tsx`, FormulaViewer renamed MathViewer. In
  `editor/mermaid/react/`, `editor.tsx` is `mermaid-editor.tsx`
  (MermaidEditor, MermaidEditorToolbar, MermaidEditorSource,
  MermaidEditorPreview); `toolbar.tsx` is gone (MermaidToolbar removed);
  `preview.tsx` is `diagram-canvas.tsx`, and DiagramPreview becomes
  MermaidPreview in `mermaid-preview.tsx`; `viewer.tsx` is
  `mermaid-viewer.tsx`, DiagramViewer renamed MermaidViewer. The `toolbar`
  prop of MathEditorProps and MermaidEditorProps in editor-core is removed.
  Slots renamed: formula-preview to math-preview, formula-viewer to
  math-viewer, diagram-viewer to mermaid-viewer. The math-editor and
  mermaid-editor items now depend on document-editor, which ships the
  family context.
- **editor-core:** keep stored email image widths, draw at the width ([0b139165](https://github.com/zeroxsolutions/ui/commit/0b139165))
  the email wire no longer writes `width: 1` for a full
  width image; it writes no width, and reads a stored 1 as one pixel.
- **editor-core:** carry layout and colour between document and email ([57a0716b](https://github.com/zeroxsolutions/ui/commit/57a0716b))
  EMAIL_GLOBAL_ATTRIBUTES is replaced by
  EMAIL_LAYOUT_ATTRIBUTES, derived from LAYOUT_NODES plus the email's
  own attributes. Text nodes carry textAlign and size instead of
  align, and a stored image width in pixels exports as a fraction.
- **editor-core:** section, space before and widths on the email wire ([5419b49e](https://github.com/zeroxsolutions/ui/commit/5419b49e))
  EMAIL_KINDS, EmailBlockKind and DEFAULT_BLOCK_TYPES
  gain 'section', so a Record keyed by EmailBlockKind needs an entry for
  it; validate walks blocks by nesting (top, section, lane) instead of
  depth, reporting a section in a lane or a section as
  block-nested-too-deep.
- **editor-core:** reserve the current document node names ([88468c8f](https://github.com/zeroxsolutions/ui/commit/88468c8f))
  defineBlock refuses a document side of type
  toggleHeading, card, bookmark, file, media or tableOfContents, and
  accepts emailButton, emailColumns and emailLane.
- **editor-core:** keep library email blocks whole and in their place ([e49416ec](https://github.com/zeroxsolutions/ui/commit/e49416ec))
  emailProfile throws editor.profile.block_is_kind for a
  block whose type is an email kind, and emailKit throws
  editor.profile.library_node for a feature holding a library block's
  node. The legal footer's text field is now sender, beside a new reason.
  builtInEmailBlockOf and defineLibraryBlock take LibraryRules in place of
  field pairs.
- **editor-core:** keep a table cell to a line and an image in the card ([bc23da22](https://github.com/zeroxsolutions/ui/commit/bc23da22))
  the image block refuses a width over 566 on write, and
  IMAGE_MAX_WIDTH is gone in favour of CONTENT_WIDTH.
- **editor-core:** add spacer, social links, hero, card and footer ([cd5a0fe6](https://github.com/zeroxsolutions/ui/commit/cd5a0fe6))
  defineEmailBlock and defineBlock refuse the types
  spacer, socialLinks, hero, card and legalFooter, which the renderer now
  knows by default. EmailBlockKind and EMAIL_KINDS gain them, and the
  default emailProfile allows them.
- **editor-core:** keep email content blocks whole through the editor ([b9d126a5](https://github.com/zeroxsolutions/ui/commit/b9d126a5))
  toEmailBlocks and docProblems carry every email kind
  when no kinds are given, where they folded headings and quotes into
  paragraphs before. Pass the profile's kinds to keep the fold.
- **editor-core:** add email heading, quote, image and table blocks ([419c98de](https://github.com/zeroxsolutions/ui/commit/419c98de))
  heading, quote, image and table are default block
  types, so defineEmailBlock refuses them and the default emailProfile()
  allows them; zx-quote, zx-table, zx-table-cell, zx-caption and the
  zx-icon classes are the base sheet's.
- **editor-core:** share the button and columns nodes with documents ([ab504430](https://github.com/zeroxsolutions/ui/commit/ab504430))
  the email nodes emailButton, emailColumns and
  emailLane are now the document nodes button, columns and column;
  emailNodeSpecs no longer declares them, and buttonNodeSpec and
  columnsNodeSpecs do.
- **editor-core:** add items and required fields to email blocks ([0e33b70d](https://github.com/zeroxsolutions/ui/commit/0e33b70d))
  EmailBlockEditor, EmailBlockEditorField and
  EmailBlockEditorAttribute are now BlockEditor, BlockEditorField and
  BlockEditorAttribute, and EmailBlockDefinitionInvalid is now
  BlockDefinitionInvalid. BlockEditor gains items, and each of its fields
  gains required.
- **editor-core:** rename the renderer's defineBlock ([c3db0ff0](https://github.com/zeroxsolutions/ui/commit/c3db0ff0))
  defineBlock from template/email is now defineBlockType.
- **editor-core:** place tagged raw values by reading the tags ([a370fc56](https://github.com/zeroxsolutions/ui/commit/a370fc56))
  MarkupRefusal is value-refused, attribute-refused or
  position-refused; url-attribute is gone. A tagged raw throws for a
  value outside text, a comment or a quoted plain attribute.
- **editor-core:** refuse unsafe tagged raw values, read text filled ([888a106a](https://github.com/zeroxsolutions/ui/commit/888a106a))
  a tagged h.raw throws EmailMarkupInvalid for an object
  value and for a value inside href, src or another link attribute.
- **editor-core:** write one fixed-weight query class per element ([b0748fda](https://github.com/zeroxsolutions/ui/commit/b0748fda))
  createQueryWriter takes the weight, and
  ComposedStylesheet gains queryWeight. When two product queries hold at
  once, a property both set on one element is decided by their order,
  not by specificity.
- **editor-core:** report attributes the write check refuses ([bb2dcac8](https://github.com/zeroxsolutions/ui/commit/bb2dcac8))
  ProblemKind gains attributes-invalid, so an exhaustive
  map of problem kinds needs an entry for it.
- **editor-core:** fill a tagged raw's text and read entities back ([924397b6](https://github.com/zeroxsolutions/ui/commit/924397b6))
  a tagged h.raw takes string, number, null or
  undefined values, no longer unknown.
- **editor-core:** cascade product queries together and over the base ([85d9418b](https://github.com/zeroxsolutions/ui/commit/85d9418b))
  composeStylesheets throws EmailStylesheetInvalid
  (selector-refused) for a :root rule inside a query that declares more
  than custom properties, as it does at the top level; QueryRules gains
  own.
- **editor-core:** compute a product's query styles per element ([7228d813](https://github.com/zeroxsolutions/ui/commit/7228d813))
  ComposedStylesheet gains `queries`, and its `head` no
  longer holds a product's class-only query rules; serialiseElements
  takes the query writer; layoutReader is a reader, not a function;
  RenderProblemKind's `lanes-mismatch` (added in this branch) is
  `lanes-count`.
- **editor-core:** check a product block's fields as the renderer does ([e11861c9](https://github.com/zeroxsolutions/ui/commit/e11861c9))
  a button node's `href` is `string | null`; a
  PrimitiveReader carries `imageSrc`; RenderProblemKind gains
  `lanes-mismatch`; EditorProfile gains optional `blocks`.
- **editor-core:** warn of CSS that common mail clients drop ([36b30fec](https://github.com/zeroxsolutions/ui/commit/36b30fec))
  ConformanceFailure is a union; a stylesheet failure
  carries `problem: 'stylesheet-unsupported'` and a `warning` and no
  `type`. EmailRenderer gains `stylesheetWarnings`.
- **editor-core:** draw the default email from primitives and CSS ([87f95391](https://github.com/zeroxsolutions/ui/commit/87f95391))
  EmailLayout returns primitives, not an { html, text }
  pair; LayoutInput carries nodes and `h` and no `theme`. A block render
  returns primitives or the old pair; RenderContext.lane() returns nodes
  and RenderContext gains `h` and `laneCount`. The paint classes zx-bg,
  zx-fg, zx-muted-fg, zx-muted-bg, zx-primary-bg, zx-primary-fg and
  zx-border are gone; elements carry their own classes always.
- **editor-core:** let a link hold any text with variables ([ea6de498](https://github.com/zeroxsolutions/ui/commit/ea6de498))
  the problem kinds href-not-url-variable and
  link-not-url-variable are replaced by href-invalid and link-invalid
  (ProblemKind), and the renderer's href-not-url-variable by href-invalid
  (RenderProblemKind). InlineLink carries href: string in place of
  variable: string, and the inline markup problem
  link-target-not-one-token is replaced by link-target-missing. The
  emailLink mark's attrs are { href } in place of { variable }; the codec
  still reads a stored { variable } mark as href '{{variable}}'.
- **editor-core:** drop the email profile's unread exports ([4e7ac424](https://github.com/zeroxsolutions/ui/commit/4e7ac424))
  fromEmailBlocks and toEmailBlocks now read and write
  the document's own nodes (bulletList, callout, codeBlock,
  horizontalRule) instead of emailList, emailCallout, emailCode and
  emailDivider, so @zui/email-editor and @zui/sms-editor must be updated
  together with editor-core 0.2. ProblemKind gains 'block-not-carried'.
  BlockMenuItem gains group, active, disabledReason, visible, items and
  destructive. The built-in commands gain selectBlockAt, duplicateBlock,
  deleteBlock and turnBlockInto. emailNodeSpecs.marks no longer lists
  bold and italic.

### ❤️ Thank You

- Lương Văn Tú

## 0.1.1 (2026-11-22)

### 🚀 Features

- **editor-core:** give the engine escape decorations and a selection ([fd44d846](https://github.com/zeroxsolutions/ui/commit/fd44d846))
- **editor-core:** hold email list items and lanes in their parents ([b27ca394](https://github.com/zeroxsolutions/ui/commit/b27ca394))
- **editor-core:** open a trigger after anything, give a leaf its text ([1cb62def](https://github.com/zeroxsolutions/ui/commit/1cb62def))
- **editor-core:** keep block ids, required blocks and locked structure ([320f7034](https://github.com/zeroxsolutions/ui/commit/320f7034))
- **editor-core:** email nodes and the email-blocks codec ([fd0de544](https://github.com/zeroxsolutions/ui/commit/fd0de544))
- **editor-core:** export, import and check an SMS body ([b7dba7e7](https://github.com/zeroxsolutions/ui/commit/b7dba7e7))
- **editor-core:** validate an email against its profile ([fb49e9de](https://github.com/zeroxsolutions/ui/commit/fb49e9de))
- **editor-core:** email and SMS profiles ([b1fd586b](https://github.com/zeroxsolutions/ui/commit/b1fd586b))
- **editor-core:** carry the message template code ([0edefcb2](https://github.com/zeroxsolutions/ui/commit/0edefcb2))

### 🩹 Fixes

- **editor-core:** refuse bounds the renderer would refuse ([7e3bc6c1](https://github.com/zeroxsolutions/ui/commit/7e3bc6c1))
- **ui:** read undo from history and re-apply the shown link ([ea8c0307](https://github.com/zeroxsolutions/ui/commit/ea8c0307))
- **editor-core:** check new blocks' ids, keep author setContent guarded ([9dedb1fd](https://github.com/zeroxsolutions/ui/commit/9dedb1fd))
- **editor-core:** keep ids off the clipboard and let a host load content ([12877aea](https://github.com/zeroxsolutions/ui/commit/12877aea))
- **editor-core:** export an unedited email block unchanged ([274a3f6c](https://github.com/zeroxsolutions/ui/commit/274a3f6c))
- **editor-core:** flag an empty list and a non-token href ([1d7b2570](https://github.com/zeroxsolutions/ui/commit/1d7b2570))
- **editor-core:** declare the package free of side effects ([3ad65a18](https://github.com/zeroxsolutions/ui/commit/3ad65a18))
- **icons,editor-core:** keep dist when building, for typecheck ([f2d8179c](https://github.com/zeroxsolutions/ui/commit/f2d8179c))

### 💅 Refactors

- **editor-core:** keep the profile core free of the engine ([9abc26cc](https://github.com/zeroxsolutions/ui/commit/9abc26cc))
- **editor-core:** list each entry's names in its index ([2a0c783b](https://github.com/zeroxsolutions/ui/commit/2a0c783b))
- **ui:** move the web registry into packages/ui ([48d7f659](https://github.com/zeroxsolutions/ui/commit/48d7f659))

### ❤️ Thank You

- Lương Văn Tú

## 0.1.0 (2026-09-28)

### 💅 Refactors

- ⚠️ rename docs-ui app to registry-ui ([bded078](https://github.com/zeroxsolutions/ui-sdk/commit/bded078))
- ⚠️ **editor-core:** make core framework-free, move react to chrome ([4363169](https://github.com/zeroxsolutions/ui-sdk/commit/4363169))
- ⚠️ ui -> docs-ui registry, editor -> headless core + chrome ([f228fe6](https://github.com/zeroxsolutions/ui-sdk/commit/f228fe6))

### ⚠️ Breaking Changes

- rename docs-ui app to registry-ui ([bded078](https://github.com/zeroxsolutions/ui-sdk/commit/bded078))
  workspace packages @zeroxsolutions/docs-ui and @zeroxsolutions/docs-ui-e2e rename to @zeroxsolutions/registry-ui and @zeroxsolutions/registry-ui-e2e.
- **editor-core:** make core framework-free, move react to chrome ([4363169](https://github.com/zeroxsolutions/ui-sdk/commit/4363169))
  the published editor-core .d.ts no longer names ReactNode, react is removed from peerDependencies, and NodeSpec.render / NodeViewProps.children / the UI-contribution icon slots are typed unknown at core. The chrome re-types these via the new editor/react-types barrel (ReactSerializeContext / ReactNodeCodec / ReactMarkCodec) and casts at the registration/read boundaries (as NodeCodec / as MarkCodec / as ReactNode).
- ui -> docs-ui registry, editor -> headless core + chrome ([f228fe6](https://github.com/zeroxsolutions/ui-sdk/commit/f228fe6))
  @zeroxsolutions/ui is deleted (registry source at
  apps/docs-ui/registry/bases/base-ui/); @zeroxsolutions/editor is renamed
  @zeroxsolutions/editor-core and trimmed to headless - its React chrome, theme, and
  built-in features are registry items now, not package exports.

### ❤️ Thank You

- Claude
- Lương Văn Tú
