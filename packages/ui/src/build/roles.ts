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
  'container',
  'copy-control',
  'data-table',
  'diagram-editor',
  'document-editor',
  'emoji-appearance-control',
  'emoji-picker',
  'field-grid',
  'field-label',
  'field-row',
  'file-icon',
  'file-preview',
  'footer',
  'form',
  'formula-editor',
  'grid',
  'header',
  'icon-frame',
  'install-command',
  'language-control',
  'list',
  'message',
  'message-composer',
  'message-editor',
  'nav',
  'number-field',
  'one-time-code-field',
  'page-layout',
  'pager',
  'password-field',
  'password-strength',
  'permission-request',
  'preview',
  'prose',
  'reasoning',
  'resize-handle',
  'save-bar',
  'search',
  'sidebar',
  'status',
  'suggestion',
  'tab',
  'table-of-contents',
  'tag-field',
  'theme-control',
  'title-bar',
  'toolbar',
  'tree',
  'tree-item',
  'unsaved-mark',
  'variant-nav',
];

/** An editor's own file, and those of them that only plug into the document editor: they draw nothing without it. */
const EDITOR_FILE = /^registry\/bases\/base-ui\/editor\//;
const DOCUMENT_PLUGIN = /^registry\/bases\/base-ui\/editor\/document\/(features|blocks|layout|uploads)\//;

/**
 * Whether an item is a component a reader picks among others of its role: a component or a block, unless every
 * editor file it ships plugs into the document editor, as an editor feature's do.
 */
function isRoleItem(item: RegistryItem): boolean {
  if (item.type !== 'registry:component' && item.type !== 'registry:block') return false;
  const editorFiles = item.files.filter((file) => EDITOR_FILE.test(file.path));
  return editorFiles.length === 0 || editorFiles.some((file) => !DOCUMENT_PLUGIN.test(file.path));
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
