import { readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { familyFindings } from './component-families';

const ROOT = resolve(import.meta.dirname, '../..');
const BASE = join(ROOT, 'registry/bases/base-ui');

/** The folders of composed items, demos and the docs site, whose files are each one family. */
const FAMILIES = [
  ...['components', 'editor', 'examples', 'hooks'].map((folder) => join(BASE, folder)),
  join(ROOT, 'src/site'),
];

/** Next.js route files, whose names the framework fixes. */
const ROUTES = new Set(['layout.tsx', 'not-found.tsx', 'page.tsx']);

/** The vendored design system and the generated icons, which no family rule decides. */
const SKIPPED = [join(BASE, 'ui'), join(BASE, 'icons/lucide')];

/** Each `.tsx` source under `directory`; a spec, a route file and the `SKIPPED` folders are none. */
function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return SKIPPED.includes(path) ? [] : sources(path);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.spec.tsx') && !ROUTES.has(entry.name) ? [path] : [];
  });
}

/**
 * The findings kept on purpose, each `<rule> <path under the package> <name>`, with why the family rules do not
 * decide them.
 */
const KEPT: Record<string, string> = {
  'no-data-slot registry/bases/base-ui/editor/document/ui/chrome-control.tsx ChromeControl':
    'draws no element of its own; the control its render prop draws keeps its own data-slot',
  'no-data-slot registry/bases/base-ui/editor/document/ui/chrome-icon.tsx ChromeIcon':
    'draws the icon component as given, whose own data-slot names it',
};

/**
 * Where a family still departs from the house rules, each `<rule> <path under the package> <name>`. A task that
 * brings a file to the rules deletes its entries.
 */
const OPEN: readonly string[] = [
  'class-const registry/bases/base-ui/editor/document/features/math/math.tsx MATH_BLOCK_WRAPPER',
  'class-const registry/bases/base-ui/editor/document/react/editor.tsx BLOCK_HANDLES',
  'class-const registry/bases/base-ui/examples/email-editor-demo.tsx css',
  'inline-export registry/bases/base-ui/editor/code/code-editor.tsx CodeEditor',
  'inline-export registry/bases/base-ui/editor/code/code-editor.tsx CodeEditorContent',
  'inline-export registry/bases/base-ui/editor/code/file-content-router.tsx FileContentRouter',
  'inline-export registry/bases/base-ui/editor/composer/chat-input.tsx ChatInput',
  'inline-export registry/bases/base-ui/editor/composer/chat-message-view.tsx ChatMessageView',
  'inline-export registry/bases/base-ui/editor/composer/triggers/trigger-layer.tsx TriggerLayer',
  'inline-export registry/bases/base-ui/editor/document/blocks/block-address-field.tsx BlockAddressField',
  'inline-export registry/bases/base-ui/editor/document/blocks/block-address-popover.tsx BlockAddressPopover',
  'inline-export registry/bases/base-ui/editor/document/features/card/card.tsx CardView',
  'inline-export registry/bases/base-ui/editor/document/features/code-block/code-block.tsx CodeBlockNodeView',
  'inline-export registry/bases/base-ui/editor/document/features/code-block/code-settings-menu.tsx CodeSettingsMenu',
  'inline-export registry/bases/base-ui/editor/document/features/columns/columns-divider.tsx ColumnsDividers',
  'inline-export registry/bases/base-ui/editor/document/features/columns/columns-toolbar.tsx ColumnsToolbar',
  'inline-export registry/bases/base-ui/editor/document/features/embed/embed.tsx EmbedView',
  'inline-export registry/bases/base-ui/editor/document/features/image/image.tsx ImageView',
  'inline-export registry/bases/base-ui/editor/document/features/math/math.tsx MathBlockView',
  'inline-export registry/bases/base-ui/editor/document/features/math/math.tsx MathInlineView',
  'inline-export registry/bases/base-ui/editor/document/features/mermaid/mermaid.tsx MermaidView',
  'inline-export registry/bases/base-ui/editor/document/features/standard/task-item-view.tsx TaskItemView',
  'inline-export registry/bases/base-ui/editor/document/features/table/table-borders.tsx TableBorders',
  'inline-export registry/bases/base-ui/editor/document/features/table/table-view.tsx TableView',
  'inline-export registry/bases/base-ui/editor/document/features/toggle/toggle.tsx ToggleView',
  'inline-export registry/bases/base-ui/editor/document/layout/resize-handles.tsx ResizeHandles',
  'inline-export registry/bases/base-ui/editor/document/react/editor-block-menu.tsx EditorBlockMenu',
  'inline-export registry/bases/base-ui/editor/document/react/editor.tsx Editor',
  'inline-export registry/bases/base-ui/editor/document/react/viewer-live.tsx ViewerLive',
  'inline-export registry/bases/base-ui/editor/document/react/viewer.tsx Viewer',
  'inline-export registry/bases/base-ui/editor/math/react/editor.tsx MathEditor',
  'inline-export registry/bases/base-ui/editor/math/react/palette.tsx MathPalette',
  'inline-export registry/bases/base-ui/editor/math/react/preview.tsx FormulaPreview',
  'inline-export registry/bases/base-ui/editor/math/react/preview.tsx FormulaRender',
  'inline-export registry/bases/base-ui/editor/math/react/toolbar.tsx MathToolbar',
  'inline-export registry/bases/base-ui/editor/math/react/viewer.tsx FormulaViewer',
  'inline-export registry/bases/base-ui/editor/mermaid/react/editor.tsx MermaidEditor',
  'inline-export registry/bases/base-ui/editor/mermaid/react/preview.tsx DiagramCanvas',
  'inline-export registry/bases/base-ui/editor/mermaid/react/preview.tsx DiagramPreview',
  'inline-export registry/bases/base-ui/editor/mermaid/react/toolbar.tsx MermaidToolbar',
  'inline-export registry/bases/base-ui/editor/mermaid/react/viewer.tsx DiagramViewer',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-address-popover.tsx EmailAddressPopover',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-block-items.tsx EmailBlockItems',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-editor.tsx EmailEditor',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-feature-view.tsx EmailFeatureView',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-inline-field.tsx EmailInlineField',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-legal-footer-view.tsx EmailLegalFooterView',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-link-popover.tsx EmailLinkPopover',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-social-links-view.tsx EmailSocialLinksView',
  'inline-export registry/bases/base-ui/editor/profiles/email/email-spacer-view.tsx EmailSpacerView',
  'inline-export registry/bases/base-ui/editor/profiles/email/nodes/button.tsx EmailButtonLabelField',
  'inline-export registry/bases/base-ui/editor/profiles/problem-marker.tsx ProblemMarker',
  'inline-export registry/bases/base-ui/editor/profiles/sms/sms-editor.tsx SmsEditor',
  'inline-export registry/bases/base-ui/editor/profiles/sms/sms-meter.tsx SmsMeter',
  'inline-export registry/bases/base-ui/editor/profiles/variables/variable-menu.tsx VariableMenu',
  'inline-export registry/bases/base-ui/editor/profiles/variables/variable-text-field.tsx VariableTextField',
  'inline-export registry/bases/base-ui/editor/shared/code-mirror/code-mirror-pane.tsx CodeMirrorPane',
  'inline-export registry/bases/base-ui/editor/shared/theme/editor-theme-provider.tsx EditorThemeProvider',
  'name-off-root registry/bases/base-ui/editor/document/features/code-block/code-block.tsx EditableCodeBlock',
  'name-off-root registry/bases/base-ui/editor/document/features/code-block/code-block.tsx ReadOnlyCodeBlock',
  'name-off-root registry/bases/base-ui/editor/document/features/columns/columns.tsx ColumnShell',
  'name-off-root registry/bases/base-ui/editor/document/features/columns/columns.tsx ColumnView',
  'name-off-root registry/bases/base-ui/editor/document/features/presets/presets-panel.tsx EditorPresetsPanel',
  'name-off-root registry/bases/base-ui/editor/document/features/presets/presets-panel.tsx EditorPresetsPanelItem',
  'name-off-root registry/bases/base-ui/editor/math/react/editor.tsx MathEditor',
  'name-off-root registry/bases/base-ui/editor/math/react/palette.tsx MathPalette',
  'name-off-root registry/bases/base-ui/editor/math/react/preview.tsx FormulaPreview',
  'name-off-root registry/bases/base-ui/editor/math/react/preview.tsx FormulaRender',
  'name-off-root registry/bases/base-ui/editor/math/react/toolbar.tsx MathToolbar',
  'name-off-root registry/bases/base-ui/editor/math/react/viewer.tsx FormulaViewer',
  'name-off-root registry/bases/base-ui/editor/mermaid/react/editor.tsx MermaidEditor',
  'name-off-root registry/bases/base-ui/editor/mermaid/react/preview.tsx DiagramCanvas',
  'name-off-root registry/bases/base-ui/editor/mermaid/react/preview.tsx DiagramPreview',
  'name-off-root registry/bases/base-ui/editor/mermaid/react/preview.tsx ZoomButton',
  'name-off-root registry/bases/base-ui/editor/mermaid/react/toolbar.tsx MermaidToolbar',
  'name-off-root registry/bases/base-ui/editor/mermaid/react/viewer.tsx DiagramViewer',
  'name-off-root registry/bases/base-ui/editor/profiles/email/email-block-feature.tsx EmailBlock',
  'name-off-root registry/bases/base-ui/editor/profiles/email/email-block-feature.tsx EmailBlockDefaultView',
  'name-off-root registry/bases/base-ui/editor/profiles/email/email-block-feature.tsx EmailBlockImage',
  'name-off-root registry/bases/base-ui/editor/profiles/email/email-block-feature.tsx EmailBlockNumberField',
  'name-off-root registry/bases/base-ui/editor/profiles/email/email-block-items.tsx EmailBlockItemFace',
  'name-off-root registry/bases/base-ui/editor/profiles/email/email-block-items.tsx EmailBlockItemField',
  'name-off-root registry/bases/base-ui/editor/profiles/email/email-block-items.tsx EmailBlockItemStill',
  'name-off-root registry/bases/base-ui/editor/profiles/email/nodes/button.tsx EmailButtonLabelField',
  'name-off-root registry/bases/base-ui/editor/profiles/email/nodes/html.tsx EmailHtmlView',
  'name-off-root registry/bases/base-ui/editor/profiles/email/nodes/unknown.tsx EmailUnknownView',
  'name-off-root registry/bases/base-ui/examples/code-editor-demo.tsx Tree',
  'name-off-root src/site/components/data-display/mdx-components.tsx HeadingAnchor',
  'name-off-root src/site/components/layout/site-footer.tsx FooterLink',
  'name-off-root src/site/components/navigation/style-picker.tsx StyleRow',
  'no-data-slot registry/bases/base-ui/components/data-display/data-table-column-header.tsx DataTableColumnHeaderAction',
  'no-data-slot registry/bases/base-ui/components/data-display/data-table.tsx DataTablePaginationStep',
  'no-data-slot registry/bases/base-ui/components/data-display/markdown-view.tsx MarkdownViewTaskCheckbox',
  'no-data-slot registry/bases/base-ui/components/data-entry/avatar-picker.tsx AvatarPickerSwatchCheck',
  'no-data-slot registry/bases/base-ui/components/data-entry/emoji-picker.tsx EmojiPicker',
  'no-data-slot registry/bases/base-ui/components/navigation/tab-bar.tsx TabBarItem',
  'no-data-slot registry/bases/base-ui/editor/code/code-editor.tsx CodeEditor',
  'no-data-slot registry/bases/base-ui/editor/code/code-editor.tsx CodeEditorContent',
  'no-data-slot registry/bases/base-ui/editor/composer/chat-message-view.tsx ChatMessageView',
  'no-data-slot registry/bases/base-ui/editor/composer/triggers/trigger-layer.tsx TriggerLayer',
  'no-data-slot registry/bases/base-ui/editor/document/blocks/block-layout-frame.tsx BlockLayoutFrameControls',
  'no-data-slot registry/bases/base-ui/editor/document/features/button/button.tsx ButtonLinkPopover',
  'no-data-slot registry/bases/base-ui/editor/document/features/callout/callout.tsx CalloutView',
  'no-data-slot registry/bases/base-ui/editor/document/features/card/card.tsx CardTextField',
  'no-data-slot registry/bases/base-ui/editor/document/features/code-block/code-block.tsx CodeBlockNodeView',
  'no-data-slot registry/bases/base-ui/editor/document/features/code-block/code-block.tsx CodeBlockView',
  'no-data-slot registry/bases/base-ui/editor/document/features/code-block/code-block.tsx EditableCodeBlock',
  'no-data-slot registry/bases/base-ui/editor/document/features/code-block/code-block.tsx ReadOnlyCodeBlock',
  'no-data-slot registry/bases/base-ui/editor/document/features/code-block/code-settings-menu.tsx CodeSettingsMenu',
  'no-data-slot registry/bases/base-ui/editor/document/features/columns/columns-toolbar.tsx ColumnsToolbar',
  'no-data-slot registry/bases/base-ui/editor/document/features/columns/columns-toolbar.tsx ColumnsToolbarButton',
  'no-data-slot registry/bases/base-ui/editor/document/features/columns/columns.tsx ColumnView',
  'no-data-slot registry/bases/base-ui/editor/document/features/columns/columns.tsx ColumnsContent',
  'no-data-slot registry/bases/base-ui/editor/document/features/columns/columns.tsx ColumnsView',
  'no-data-slot registry/bases/base-ui/editor/document/features/embed/embed.tsx EmbedLayout',
  'no-data-slot registry/bases/base-ui/editor/document/features/embed/embed.tsx EmbedView',
  'no-data-slot registry/bases/base-ui/editor/document/features/image/image.tsx ImageEditView',
  'no-data-slot registry/bases/base-ui/editor/document/features/image/image.tsx ImageView',
  'no-data-slot registry/bases/base-ui/editor/document/features/math/math.tsx MathBlockView',
  'no-data-slot registry/bases/base-ui/editor/document/features/math/math.tsx MathInlineForm',
  'no-data-slot registry/bases/base-ui/editor/document/features/math/math.tsx MathInlineView',
  'no-data-slot registry/bases/base-ui/editor/document/features/mention/mention.tsx MentionView',
  'no-data-slot registry/bases/base-ui/editor/document/features/mermaid/mermaid.tsx MermaidView',
  'no-data-slot registry/bases/base-ui/editor/document/features/section/section-toolbar.tsx SectionToolbar',
  'no-data-slot registry/bases/base-ui/editor/document/features/section/section-toolbar.tsx SectionToolbarBackground',
  'no-data-slot registry/bases/base-ui/editor/document/features/section/section-toolbar.tsx SectionToolbarMenu',
  'no-data-slot registry/bases/base-ui/editor/document/features/section/section-toolbar.tsx SectionToolbarTrigger',
  'no-data-slot registry/bases/base-ui/editor/document/features/section/section.tsx SectionContent',
  'no-data-slot registry/bases/base-ui/editor/document/features/standard/task-item-view.tsx TaskItemView',
  'no-data-slot registry/bases/base-ui/editor/document/react/editor-block-menu.tsx EditorBlockMenu',
  'no-data-slot registry/bases/base-ui/editor/document/react/editor-block-menu.tsx EditorBlockMenuGroup',
  'no-data-slot registry/bases/base-ui/editor/document/react/editor-block-menu.tsx EditorBlockMenuReason',
  'no-data-slot registry/bases/base-ui/editor/document/react/editor.tsx Editor',
  'no-data-slot registry/bases/base-ui/editor/document/react/viewer-live.tsx ViewerLive',
  'no-data-slot registry/bases/base-ui/editor/document/react/viewer.tsx Viewer',
  'no-data-slot registry/bases/base-ui/editor/math/react/palette.tsx MathPalette',
  'no-data-slot registry/bases/base-ui/editor/math/react/preview.tsx FormulaPreview',
  'no-data-slot registry/bases/base-ui/editor/math/react/toolbar.tsx MathToolbar',
  'no-data-slot registry/bases/base-ui/editor/mermaid/react/preview.tsx DiagramPreview',
  'no-data-slot registry/bases/base-ui/editor/mermaid/react/preview.tsx ZoomButton',
  'no-data-slot registry/bases/base-ui/editor/mermaid/react/toolbar.tsx MermaidToolbar',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/email-block-feature.tsx EmailBlockImage',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/email-block-feature.tsx EmailBlockNumberField',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/email-block-items.tsx EmailBlockItemFace',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/email-block-items.tsx EmailBlockItemField',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/email-editor.tsx EmailEditorBubbleMenu',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/email-feature-view.tsx EmailFeatureView',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/email-social-links-view.tsx EmailSocialLinksView',
  'no-data-slot registry/bases/base-ui/editor/profiles/email/nodes/button.tsx EmailButtonLabelField',
  'no-data-slot registry/bases/base-ui/editor/shared/theme/editor-theme-provider.tsx EditorThemeProvider',
  'no-data-slot src/site/components/data-display/block-frame.tsx BlockFrame',
  'no-data-slot src/site/components/data-display/block-frame.tsx BlockFrameInStyle',
  'no-data-slot src/site/components/data-display/component-source.tsx ComponentSource',
  'no-data-slot src/site/components/data-display/docs-code-card.tsx DocsCodeCard',
  'no-data-slot src/site/components/data-display/example-preview-toolbar.tsx ExamplePreviewToolbarDevice',
  'no-data-slot src/site/components/data-display/example-preview.tsx ExamplePreview',
  'no-data-slot src/site/components/data-display/example-source.tsx ExampleSource',
  'no-data-slot src/site/components/data-display/example-view-link.tsx ExampleViewLink',
  'no-data-slot src/site/components/data-display/home-page-code.tsx HomePageCode',
  'no-data-slot src/site/components/data-display/icon-gallery.tsx IconGallery',
  'no-data-slot src/site/components/data-display/icon-gallery.tsx IconGalleryCode',
  'no-data-slot src/site/components/data-display/mdx-components.tsx HeadingAnchor',
  'no-data-slot src/site/components/data-display/registry-example.tsx RegistryExample',
  'no-data-slot src/site/components/data-display/registry-example.tsx RegistryExamplesProvider',
  'no-data-slot src/site/components/data-display/source-code-card.tsx SourceCodeCard',
  'no-data-slot src/site/components/data-display/styled-source.tsx StyledSource',
  'no-data-slot src/site/components/general/page-style.tsx PageStyle',
  'no-data-slot src/site/components/layout/docs-columns.tsx DocsColumns',
  'no-data-slot src/site/components/layout/site-footer.tsx FooterLink',
  'no-data-slot src/site/components/navigation/docs-search.tsx DocsSearch',
  'no-data-slot src/site/components/navigation/docs-search.tsx DocsSearchResultMarks',
  'no-data-slot src/site/components/navigation/docs-search.tsx DocsSearchResults',
  'no-data-slot src/site/components/navigation/docs-toc.tsx DocsToc',
  'no-data-slot src/site/components/navigation/host-link.tsx HostLink',
  'no-data-slot src/site/components/navigation/link-tabs.tsx LinkTabsItem',
  'no-data-slot src/site/components/navigation/link-tabs.tsx LinkTabsItemFromUrl',
  'no-data-slot src/site/components/navigation/mobile-nav.tsx MobileNav',
  'no-data-slot src/site/components/navigation/site-header-nav.tsx SiteHeaderNav',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePicker',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePickerFromUrl',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePickerLabel',
  'no-data-slot src/site/providers/site-nav-provider.tsx SiteNavProvider',
];

describe('the component families', () => {
  const found = FAMILIES.flatMap(sources)
    .flatMap((file) => familyFindings([file]))
    .map(({ rule, file, name }) => `${rule} ${relative(ROOT, file)} ${name}`);

  it('finds no component off the house rules beyond the open list', () => {
    expect(found.filter((entry) => !(entry in KEPT) && !OPEN.includes(entry))).toEqual([]);
  });

  it('keeps no open entry that no longer occurs', () => {
    expect(OPEN.filter((entry) => !found.includes(entry))).toEqual([]);
  });

  it('keeps no entry that no longer occurs', () => {
    expect(Object.keys(KEPT).filter((entry) => !found.includes(entry))).toEqual([]);
  });
});
