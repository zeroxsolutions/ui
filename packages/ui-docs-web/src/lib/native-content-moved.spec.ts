// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

import { describe, expect, it } from 'vitest';

import { nativeUnits, pageText } from '../test/native-content';

const ROOT = resolve(import.meta.dirname, '../../../..');
const NATIVE_CONTENT = resolve(ROOT, 'packages/native-ui-docs-web/content/native');

/** Each moved native page, by its path under the native content, and the web page it moved to, from the repo root. */
const MOVED: Record<string, string> = {
  'components/status-indicator.mdx': 'packages/ui-docs-web/content/docs/components/base/status-indicator.mdx',
  'components/chat-message.mdx': 'packages/ui-docs-web/content/docs/components/base/chat-message.mdx',
  'components/code-card.mdx': 'packages/ui-docs-web/content/docs/components/base/code-card.mdx',
  'components/data-table.mdx': 'packages/ui-docs-web/content/docs/components/base/data-table.mdx',
  'components/data-table-column-header.mdx':
    'packages/ui-docs-web/content/docs/components/base/data-table-column-header.mdx',
  'components/detail-card.mdx': 'packages/ui-docs-web/content/docs/components/base/detail-card.mdx',
  'components/pressable-card.mdx': 'packages/ui-docs-web/content/docs/components/base/pressable-card.mdx',
  'components/file-tree.mdx': 'packages/ui-docs-web/content/docs/components/base/file-tree.mdx',
  'components/file-type-icon.mdx': 'packages/ui-docs-web/content/docs/components/base/file-type-icon.mdx',
  'components/font-preview.mdx': 'packages/ui-docs-web/content/docs/components/base/font-preview.mdx',
  'components/image-preview.mdx': 'packages/ui-docs-web/content/docs/components/base/image-preview.mdx',
  'components/markdown-view.mdx': 'packages/ui-docs-web/content/docs/components/base/markdown-view.mdx',
  'components/tree-item.mdx': 'packages/ui-docs-web/content/docs/components/base/tree-item.mdx',
  'components/avatar-picker.mdx': 'packages/ui-docs-web/content/docs/components/base/avatar-picker.mdx',
  'components/emoji-appearance-toggle-group.mdx':
    'packages/ui-docs-web/content/docs/components/base/emoji-appearance-toggle-group.mdx',
  'components/emoji-picker.mdx': 'packages/ui-docs-web/content/docs/components/base/emoji-picker.mdx',
  'components/language-combobox.mdx': 'packages/ui-docs-web/content/docs/components/base/language-combobox.mdx',
  'components/language-toggle-group.mdx': 'packages/ui-docs-web/content/docs/components/base/language-toggle-group.mdx',
  'components/number-field.mdx': 'packages/ui-docs-web/content/docs/components/base/number-field.mdx',
  'components/one-time-code-input.mdx': 'packages/ui-docs-web/content/docs/components/base/one-time-code-input.mdx',
  'components/password-input.mdx': 'packages/ui-docs-web/content/docs/components/base/password-input.mdx',
  'components/record-field-group.mdx': 'packages/ui-docs-web/content/docs/components/base/record-field-group.mdx',
  'components/tag-input.mdx': 'packages/ui-docs-web/content/docs/components/base/tag-input.mdx',
  'components/width-handle.mdx': 'packages/ui-docs-web/content/docs/components/base/width-handle.mdx',
  'components/copy-button.mdx': 'packages/ui-docs-web/content/docs/components/base/copy-button.mdx',
  'components/password-strength-card.mdx':
    'packages/ui-docs-web/content/docs/components/base/password-strength-card.mdx',
  'components/permission-card.mdx': 'packages/ui-docs-web/content/docs/components/base/permission-card.mdx',
  'components/reasoning-collapsible.mdx': 'packages/ui-docs-web/content/docs/components/base/reasoning-collapsible.mdx',
  'components/unsaved-changes-toolbar.mdx':
    'packages/ui-docs-web/content/docs/components/base/unsaved-changes-toolbar.mdx',
  'components/unsaved-indicator.mdx': 'packages/ui-docs-web/content/docs/components/base/unsaved-indicator.mdx',
  'components/animated-grid-pattern.mdx': 'packages/ui-docs-web/content/docs/components/base/animated-grid-pattern.mdx',
  'components/meteors.mdx': 'packages/ui-docs-web/content/docs/components/base/meteors.mdx',
  'components/chat-suggestion-item.mdx': 'packages/ui-docs-web/content/docs/components/base/chat-suggestion-item.mdx',
  'components/collapsible-card.mdx': 'packages/ui-docs-web/content/docs/components/base/collapsible-card.mdx',
  'components/icon-label.mdx': 'packages/ui-docs-web/content/docs/components/base/icon-label.mdx',
  'components/icon-media.mdx': 'packages/ui-docs-web/content/docs/components/base/icon-media.mdx',
  'components/center.mdx': 'packages/ui-docs-web/content/docs/components/base/center.mdx',
  'components/floating-toolbar.mdx': 'packages/ui-docs-web/content/docs/components/base/floating-toolbar.mdx',
  'components/page-container.mdx': 'packages/ui-docs-web/content/docs/components/base/page-container.mdx',
  'components/panel-field-group.mdx': 'packages/ui-docs-web/content/docs/components/base/panel-field-group.mdx',
  'components/panel-header.mdx': 'packages/ui-docs-web/content/docs/components/base/panel-header.mdx',
  'components/panel-row.mdx': 'packages/ui-docs-web/content/docs/components/base/panel-row.mdx',
  'components/responsive-grid.mdx': 'packages/ui-docs-web/content/docs/components/base/responsive-grid.mdx',
  'components/scrollable-list.mdx': 'packages/ui-docs-web/content/docs/components/base/scrollable-list.mdx',
  'components/closable-tab.mdx': 'packages/ui-docs-web/content/docs/components/base/closable-tab.mdx',
  'components/command-menu.mdx': 'packages/ui-docs-web/content/docs/components/base/command-menu.mdx',
  'components/tab-bar.mdx': 'packages/ui-docs-web/content/docs/components/base/tab-bar.mdx',
  'components/theme.mdx': 'packages/ui-docs-web/content/docs/components/base/theme.mdx',
  'components/text.mdx': 'packages/ui-docs-web/content/docs/components/base/text.mdx',
  'components/icon.mdx': 'packages/ui-docs-web/content/docs/components/base/icon.mdx',
  'components/direction.mdx': 'packages/ui-docs-web/content/docs/components/base/direction.mdx',
  'components/button.mdx': 'packages/ui-docs-web/content/docs/components/base/button.mdx',
  'components/button-group.mdx': 'packages/ui-docs-web/content/docs/components/base/button-group.mdx',
  'components/toggle.mdx': 'packages/ui-docs-web/content/docs/components/base/toggle.mdx',
  'components/toggle-group.mdx': 'packages/ui-docs-web/content/docs/components/base/toggle-group.mdx',
  'components/label.mdx': 'packages/ui-docs-web/content/docs/components/base/label.mdx',
  'components/field.mdx': 'packages/ui-docs-web/content/docs/components/base/field.mdx',
  'components/form.mdx': 'packages/ui-docs-web/content/docs/components/base/form.mdx',
  'components/questionnaire.mdx': 'packages/ui-docs-web/content/docs/components/base/questionnaire.mdx',
  'components/input.mdx': 'packages/ui-docs-web/content/docs/components/base/input.mdx',
  'components/input-group.mdx': 'packages/ui-docs-web/content/docs/components/base/input-group.mdx',
  'components/input-otp.mdx': 'packages/ui-docs-web/content/docs/components/base/input-otp.mdx',
  'components/textarea.mdx': 'packages/ui-docs-web/content/docs/components/base/textarea.mdx',
  'components/checkbox.mdx': 'packages/ui-docs-web/content/docs/components/base/checkbox.mdx',
  'components/radio-group.mdx': 'packages/ui-docs-web/content/docs/components/base/radio-group.mdx',
  'components/select.mdx': 'packages/ui-docs-web/content/docs/components/base/select.mdx',
  'components/native-select.mdx': 'packages/ui-docs-web/content/docs/components/base/native-select.mdx',
  'components/combobox.mdx': 'packages/ui-docs-web/content/docs/components/base/combobox.mdx',
  'components/slider.mdx': 'packages/ui-docs-web/content/docs/components/base/slider.mdx',
  'components/calendar.mdx': 'packages/ui-docs-web/content/docs/components/base/calendar.mdx',
  'components/switch.mdx': 'packages/ui-docs-web/content/docs/components/base/switch.mdx',
  'components/alert.mdx': 'packages/ui-docs-web/content/docs/components/base/alert.mdx',
  'components/avatar.mdx': 'packages/ui-docs-web/content/docs/components/base/avatar.mdx',
  'components/badge.mdx': 'packages/ui-docs-web/content/docs/components/base/badge.mdx',
  'components/card.mdx': 'packages/ui-docs-web/content/docs/components/base/card.mdx',
  'components/empty.mdx': 'packages/ui-docs-web/content/docs/components/base/empty.mdx',
  'components/item.mdx': 'packages/ui-docs-web/content/docs/components/base/item.mdx',
  'components/kbd.mdx': 'packages/ui-docs-web/content/docs/components/base/kbd.mdx',
  'components/table.mdx': 'packages/ui-docs-web/content/docs/components/base/table.mdx',
  'components/chart.mdx': 'packages/ui-docs-web/content/docs/components/base/chart.mdx',
  'components/code-block.mdx': 'packages/ui-docs-web/content/docs/components/base/code-block.mdx',
  'components/attachment.mdx': 'packages/ui-docs-web/content/docs/components/base/attachment.mdx',
  'components/bubble.mdx': 'packages/ui-docs-web/content/docs/components/base/bubble.mdx',
  'components/marker.mdx': 'packages/ui-docs-web/content/docs/components/base/marker.mdx',
  'components/message.mdx': 'packages/ui-docs-web/content/docs/components/base/message.mdx',
  'components/message-scroller.mdx': 'packages/ui-docs-web/content/docs/components/base/message-scroller.mdx',
  'components/trace.mdx': 'packages/ui-docs-web/content/docs/components/base/trace.mdx',
  'components/progress.mdx': 'packages/ui-docs-web/content/docs/components/base/progress.mdx',
  'components/spinner.mdx': 'packages/ui-docs-web/content/docs/components/base/spinner.mdx',
  'components/sonner.mdx': 'packages/ui-docs-web/content/docs/components/base/sonner.mdx',
  'components/toast.mdx': 'packages/ui-docs-web/content/docs/components/base/toast.mdx',
  'components/separator.mdx': 'packages/ui-docs-web/content/docs/components/base/separator.mdx',
  'components/skeleton.mdx': 'packages/ui-docs-web/content/docs/components/base/skeleton.mdx',
  'components/aspect-ratio.mdx': 'packages/ui-docs-web/content/docs/components/base/aspect-ratio.mdx',
  'components/scroll-area.mdx': 'packages/ui-docs-web/content/docs/components/base/scroll-area.mdx',
  'components/carousel.mdx': 'packages/ui-docs-web/content/docs/components/base/carousel.mdx',
  'components/resizable.mdx': 'packages/ui-docs-web/content/docs/components/base/resizable.mdx',
  'components/accordion.mdx': 'packages/ui-docs-web/content/docs/components/base/accordion.mdx',
  'components/collapsible.mdx': 'packages/ui-docs-web/content/docs/components/base/collapsible.mdx',
  'components/alert-dialog.mdx': 'packages/ui-docs-web/content/docs/components/base/alert-dialog.mdx',
  'components/dialog.mdx': 'packages/ui-docs-web/content/docs/components/base/dialog.mdx',
  'components/sheet.mdx': 'packages/ui-docs-web/content/docs/components/base/sheet.mdx',
  'components/drawer.mdx': 'packages/ui-docs-web/content/docs/components/base/drawer.mdx',
  'components/popover.mdx': 'packages/ui-docs-web/content/docs/components/base/popover.mdx',
  'components/tooltip.mdx': 'packages/ui-docs-web/content/docs/components/base/tooltip.mdx',
  'components/hover-card.mdx': 'packages/ui-docs-web/content/docs/components/base/hover-card.mdx',
  'components/dropdown-menu.mdx': 'packages/ui-docs-web/content/docs/components/base/dropdown-menu.mdx',
  'components/context-menu.mdx': 'packages/ui-docs-web/content/docs/components/base/context-menu.mdx',
  'components/menubar.mdx': 'packages/ui-docs-web/content/docs/components/base/menubar.mdx',
  'components/command.mdx': 'packages/ui-docs-web/content/docs/components/base/command.mdx',
  'components/tabs.mdx': 'packages/ui-docs-web/content/docs/components/base/tabs.mdx',
  'components/navigation-menu.mdx': 'packages/ui-docs-web/content/docs/components/base/navigation-menu.mdx',
  'components/sidebar.mdx': 'packages/ui-docs-web/content/docs/components/base/sidebar.mdx',
  'components/breadcrumb.mdx': 'packages/ui-docs-web/content/docs/components/base/breadcrumb.mdx',
  'components/pagination.mdx': 'packages/ui-docs-web/content/docs/components/base/pagination.mdx',
  'components/document-editor.mdx': 'packages/editor-docs-web/content/docs/editor/document-editor.mdx',
  'components/email-editor.mdx': 'packages/editor-docs-web/content/docs/editor/email-editor.mdx',
  'components/sms-editor.mdx': 'packages/editor-docs-web/content/docs/editor/sms-editor.mdx',
  'docs/index.mdx': 'packages/ui-docs-web/content/docs/index.mdx',
  'docs/installation.mdx': 'packages/ui-docs-web/content/docs/installation.mdx',
  'docs/brand-marks.mdx': 'packages/ui-docs-web/content/docs/packages/icons.mdx',
  'components/index.mdx': 'packages/ui-docs-web/content/docs/components/base/index.mdx',
};

/** The sentences of a moved native page that no web page keeps, by the page's path, with the reason. */
const DROPPED: Record<string, { reason: string; sentences: readonly string[] }> = {
  'docs/index.mdx': {
    reason: "the zone's engine switch and live preview, which the change removes",
    sentences: [
      'The previews have no QR code for a phone.',
      'A component page is read under one engine, and the NativeWind / Uniwind switch in the header, or in its Menu on a narrow screen, moves it to the other.',
      "Each component page opens on a live preview: the item's demo drawn by React Native for Web, in the style the header's picker shows and the site's light or dark mode.",
      "Its Code tab holds the demo's source.",
      'A web build can differ from a device in fonts, shadows and gestures, so check an item on iOS and Android before relying on a detail the preview shows.',
    ],
  },
};

/** The web page of an item the web registry lacks, whose page the native page alone fills. */
const webItems = new Set(
  (
    JSON.parse(readFileSync(resolve(ROOT, 'packages/ui/registry.json'), 'utf8')) as { items: { name: string }[] }
  ).items.map((item) => item.name),
);

function isNativeOnly(target: string): boolean {
  const name = /\/components\/base\/([^/]+)\.mdx$/.exec(target)?.[1];
  return name !== undefined && name !== 'index' && !webItems.has(name);
}

/** Every `.mdx` under `dir`, by its path from `dir`. */
function mdxUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.mdx'))
    .map((path) => path.split(sep).join('/'));
}

describe('the moved native content', () => {
  it('moves every native page', () => {
    expect(mdxUnder(NATIVE_CONTENT).filter((path) => !(path in MOVED))).toEqual([]);
  });

  it('keeps every sentence of each moved native page', () => {
    const missing = Object.entries(MOVED).flatMap(([path, target]) => {
      const units = nativeUnits(readFileSync(resolve(NATIVE_CONTENT, path), 'utf8'), isNativeOnly(target));
      const dropped = DROPPED[path]?.sentences ?? [];
      const text = pageText(readFileSync(resolve(ROOT, target), 'utf8'));
      return [
        ...units.filter((unit) => !dropped.includes(unit) && !text.includes(unit)).map((unit) => `${path}: ${unit}`),
        ...dropped
          .filter((sentence) => !units.includes(sentence))
          .map((sentence) => `${path}: drops "${sentence}", which it does not say`),
      ];
    });
    expect(missing).toEqual([]);
  });
});
