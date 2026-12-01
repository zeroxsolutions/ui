import type { RegistryItem } from './registry-checks';

/**
 * Every role a web item carries, each what a component is for and the same on every form of it. A role is added
 * here with the first item that has it, and leaves with the last.
 */
export const ROLES: readonly string[] = [
  'alignment',
  'article',
  'avatar-picker',
  'background',
  'card',
  'code-block',
  'code-editor',
  'column-header',
  'command-menu',
  'container',
  'copy-control',
  'data-table',
  'diagram-editor',
  'document-editor',
  'emoji-appearance-control',
  'emoji-picker',
  'field-group',
  'field-label',
  'field-row',
  'file-icon',
  'file-preview',
  'footer',
  'formula-editor',
  'grid',
  'header',
  'icon-frame',
  'indicator',
  'install-command',
  'language-control',
  'list',
  'markdown-view',
  'message',
  'message-composer',
  'message-editor',
  'nav',
  'number-field',
  'one-time-code-field',
  'page-layout',
  'pager',
  'panel-header',
  'password-field',
  'password-strength',
  'permission-request',
  'preview',
  'reasoning',
  'resize-handle',
  'save-bar',
  'search',
  'sidebar',
  'suggestion',
  'tab',
  'table-of-contents',
  'tag-field',
  'theme-control',
  'toolbar',
  'tree',
  'tree-item',
  'variant-nav',
];

/**
 * Whether an item is a component a reader picks among others of its role: a component or a block whose first file
 * is a component's. An editor feature is none, as its first file is the `index.ts` the document editor plugs in.
 */
function isRoleItem(item: RegistryItem): boolean {
  return (
    (item.type === 'registry:component' || item.type === 'registry:block') &&
    (item.files[0]?.path ?? '').endsWith('.tsx')
  );
}

/**
 * Each component item's `categories` are its kind and then one of `roles`; every other item's hold no role; and
 * every role is a lower-case kebab word group some item carries.
 */
export function roleProblems(items: RegistryItem[], roles: readonly string[]): string[] {
  const carried = new Set(items.filter(isRoleItem).map((item) => item.categories?.[1]));
  return [
    ...items.flatMap((item) => {
      const [, ...after] = item.categories ?? [];
      if (!isRoleItem(item)) return after.length === 0 ? [] : [`${item.name}: should carry no role`];
      if (after.length !== 1) return [`${item.name}: categories should be a kind and a role`];
      return roles.includes(after[0]) ? [] : [`${item.name}: ${after[0]} is no role of the list`];
    }),
    ...roles.filter((role) => !/^[a-z]+(-[a-z]+)*$/.test(role)).map((role) => `${role}: is no kebab word group`),
    ...roles.filter((role) => !carried.has(role)).map((role) => `${role}: is the role of no item`),
  ];
}
