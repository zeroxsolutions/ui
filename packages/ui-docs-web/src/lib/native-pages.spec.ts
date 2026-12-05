// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const PACKAGES = resolve(import.meta.dirname, '../../..');
const CONTENT = resolve(PACKAGES, 'ui-docs-web/content');
const EDITOR_CONTENT = resolve(PACKAGES, 'editor-docs-web/content');

/**
 * The native items whose page has no React Native tab yet. Each content move deletes the names it gives a tab, and
 * the list is empty once every native page has moved.
 */
const PENDING: ReadonlySet<string> = new Set([
  'accordion',
  'alert',
  'alert-dialog',
  'animated-grid-pattern',
  'aspect-ratio',
  'attachment',
  'avatar',
  'avatar-picker',
  'badge',
  'breadcrumb',
  'bubble',
  'button',
  'button-group',
  'calendar',
  'card',
  'carousel',
  'center',
  'chart',
  'chat-message',
  'chat-suggestion-item',
  'checkbox',
  'closable-tab',
  'code-block',
  'code-card',
  'collapsible',
  'collapsible-card',
  'combobox',
  'command',
  'command-menu',
  'context-menu',
  'copy-button',
  'data-table',
  'data-table-column-header',
  'detail-card',
  'dialog',
  'direction',
  'document-editor',
  'drawer',
  'dropdown-menu',
  'email-editor',
  'emoji-appearance-toggle-group',
  'emoji-picker',
  'empty',
  'field',
  'file-tree',
  'file-type-icon',
  'floating-toolbar',
  'font-preview',
  'form',
  'hover-card',
  'icon',
  'icon-label',
  'icon-media',
  'image-preview',
  'input',
  'input-group',
  'input-otp',
  'item',
  'kbd',
  'label',
  'language-combobox',
  'language-toggle-group',
  'markdown-view',
  'marker',
  'menubar',
  'message',
  'message-scroller',
  'meteors',
  'native-select',
  'navigation-menu',
  'number-field',
  'one-time-code-input',
  'page-container',
  'pagination',
  'panel-field-group',
  'panel-header',
  'panel-row',
  'password-input',
  'password-strength-card',
  'permission-card',
  'popover',
  'pressable-card',
  'progress',
  'questionnaire',
  'radio-group',
  'reasoning-collapsible',
  'record-field-group',
  'resizable',
  'responsive-grid',
  'scroll-area',
  'scrollable-list',
  'select',
  'separator',
  'sheet',
  'sidebar',
  'skeleton',
  'slider',
  'sms-editor',
  'sonner',
  'spinner',
  'switch',
  'tab-bar',
  'table',
  'tabs',
  'tag-input',
  'text',
  'textarea',
  'theme',
  'toast',
  'toggle',
  'toggle-group',
  'tooltip',
  'trace',
  'tree-item',
  'unsaved-changes-toolbar',
  'unsaved-indicator',
  'width-handle',
]);

/** The React Native tab's opening tag, which a page with a native twin holds. */
const NATIVE_TAB = '<PlatformTab platform="react-native">';

/** A React tab's body, captured. */
const REACT_TAB = /<PlatformTab platform="react">([\s\S]*?)<\/PlatformTab>/g;

/** The items that exist only in native, whose page shows the React Native tab alone. */
const NATIVE_FOUNDATIONS = ['theme', 'text', 'icon'];

interface RegistryItem {
  name: string;
  type: string;
  files?: { path: string }[];
}

function readItems(path: string): RegistryItem[] {
  return (JSON.parse(readFileSync(path, 'utf8')) as { items: RegistryItem[] }).items;
}

/** The native items that are owed a page: the components and the theme, the icons aside. */
const nativeItems = readItems(resolve(PACKAGES, 'native-ui/registry.json'))
  .filter((item) => ['registry:ui', 'registry:component', 'registry:theme'].includes(item.type))
  .filter((item) => !(item.files?.[0]?.path ?? '').startsWith('src/registry/icons/'))
  .map((item) => item.name);

/** shadcn's own primitives that the native registry ports and the web registry does not publish. */
const upstreamPorts = (() => {
  const web = new Set(readItems(resolve(PACKAGES, 'ui/registry.json')).map((item) => item.name));
  const upstream = JSON.parse(
    readFileSync(resolve(PACKAGES, 'shadcn-upstream/snapshot/registry-ui-items.json'), 'utf8'),
  ) as string[];
  return upstream.filter((name) => !web.has(name));
})();

/** The page of a native item's name, a component page or an editor page; `undefined` where neither is written. */
function pageOf(name: string): string | undefined {
  return [join(CONTENT, 'docs/components/base', `${name}.mdx`), join(EDITOR_CONTENT, 'docs/editor', `${name}.mdx`)]
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path, 'utf8'))[0];
}

/** Every `.mdx` file under `root`, by its path from the packages folder. */
function contentPages(root: string): [path: string, source: string][] {
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => [join(root, file).slice(PACKAGES.length + 1), readFileSync(join(root, file), 'utf8')]);
}

const pages = [...contentPages(CONTENT), ...contentPages(EDITOR_CONTENT)];

function collapsed(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

describe('the native pages', () => {
  it('gives every native component a page with a React Native tab', () => {
    expect(nativeItems.length).toBeGreaterThan(0);
    const missing = nativeItems.filter((name) => !PENDING.has(name) && !pageOf(name)?.includes(NATIVE_TAB));
    expect(missing).toEqual([]);
  });

  it('keeps no pending name that has its tab', () => {
    expect([...PENDING].filter((name) => pageOf(name)?.includes(NATIVE_TAB))).toEqual([]);
    expect([...PENDING].filter((name) => !nativeItems.includes(name))).toEqual([]);
  });

  it('names no item the native registry lacks', () => {
    const named = pages.flatMap(([path, source]) =>
      [...source.matchAll(/<NativeAddCommand\b[^>]*?\bname="([^"]+)"/g)].map(([, name]) => ({ path, name })),
    );
    expect(named.filter(({ name }) => !nativeItems.includes(name ?? ''))).toEqual([]);
  });

  it('leaves no /native/ link in the content', () => {
    const linking = pages.filter(([, source]) => source.includes('](/native') || source.includes('href="/native'));
    expect(linking.map(([path]) => path)).toEqual([]);
  });

  it('gives each upstream port a React tab of the shadcn add line and its ui.shadcn.com page alone', () => {
    expect(upstreamPorts).toHaveLength(65);
    const wrong = upstreamPorts
      .filter((name) => !PENDING.has(name))
      .flatMap((name) => {
        const page = pageOf(name) ?? '';
        const title = /^title:\s*(.*)$/m.exec(page)?.[1]?.trim();
        const expected = collapsed(
          `\`\`\`bash\npnpm dlx shadcn@latest add ${name}\n\`\`\`\n\n` +
            `[${title} on ui.shadcn.com](https://ui.shadcn.com/docs/components/base/${name})`,
        );
        const tabs = [...page.matchAll(REACT_TAB)].map(([, body = '']) => collapsed(body));
        return tabs.length === 1 && tabs[0] === expected ? [] : [{ name, tabs }];
      });
    expect(wrong).toEqual([]);
  });

  it('gives theme, text and icon no React tab', () => {
    const wrong = NATIVE_FOUNDATIONS.filter((name) => !PENDING.has(name)).filter((name) =>
      pageOf(name)?.includes('<PlatformTab platform="react">'),
    );
    expect(wrong).toEqual([]);
  });
});
