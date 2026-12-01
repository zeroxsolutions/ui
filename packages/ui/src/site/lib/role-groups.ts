/** A published item, as a components list shows it. */
export interface RoleItem {
  name: string;
  title: string;
  description: string;
  /** The heading of the category the list shows it under. */
  category: string;
  /** What the component is for, in the word every form of it carries; empty for an item that carries none. */
  role: string;
  /** Its page, where it has one. */
  href?: string;
}

/** An item, and the forms of its role in other categories where it is the only one in its own. */
export interface RoleEntry {
  item: RoleItem;
  elsewhere?: RoleItem[];
}

/** The forms of one role in one category, and those the list shows in its other categories. */
export interface RoleGroup {
  role: string;
  /** The role's name, with the category's where the list has a group of the role in another too. */
  heading: string;
  items: RoleEntry[];
  elsewhere: RoleItem[];
}

/** A category of a components list: the items with no form of their role beside them, then each role with several. */
export interface RoleCategory {
  category: string;
  items: RoleEntry[];
  roles: RoleGroup[];
}

/** The items by one of their words, each word's in the order they came. */
function groupBy(items: readonly RoleItem[], key: 'category' | 'role'): Map<string, RoleItem[]> {
  const groups = new Map<string, RoleItem[]>();
  for (const item of items) groups.set(item[key], [...(groups.get(item[key]) ?? []), item]);
  return groups;
}

/** `items` by category and then by role, each in the order it first appears; an item of no role stands alone. */
export function roleGroups(items: readonly RoleItem[]): RoleCategory[] {
  const forms = groupBy(items, 'role');
  const formsOf = ({ role }: RoleItem): RoleItem[] => (role === '' ? [] : (forms.get(role) ?? []));
  const elsewhere = (item: RoleItem): RoleItem[] => formsOf(item).filter((form) => form.category !== item.category);
  const beside = (item: RoleItem): RoleItem[] => formsOf(item).filter((form) => form.category === item.category);
  return [...groupBy(items, 'category')].map(([category, listed]) => ({
    category,
    items: listed.filter((item) => beside(item).length < 2).map((item) => ({ item, elsewhere: elsewhere(item) })),
    roles: [
      ...groupBy(
        listed.filter((item) => beside(item).length > 1),
        'role',
      ),
    ].map(([role, siblings]) => {
      const others = elsewhere(siblings[0]);
      const repeated = others.some((item) => beside(item).length > 1);
      return {
        role,
        heading: repeated ? `${kebabLabel(role)} (${category})` : kebabLabel(role),
        items: siblings.map((item) => ({ item })),
        elsewhere: others,
      };
    }),
  }));
}

/** A kebab word group as a heading: `data-display` reads `Data display`. */
export function kebabLabel(words: string): string {
  const label = words.replaceAll('-', ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** A components list as Markdown, in the categories, the roles and the order `RoleList` draws it in. */
export function roleListMarkdown(items: readonly RoleItem[]): string {
  const title = ({ title: text, href }: RoleItem): string => (href === undefined ? text : `[${text}](${href})`);
  const seeAlso = (siblings: readonly RoleItem[] = []): string[] =>
    siblings.length === 0
      ? []
      : [`See also: ${siblings.map((item) => `${title(item)} (${item.category})`).join(', ')}`];
  const list = (entries: readonly RoleEntry[]): string =>
    entries
      .map(({ item, elsewhere }) => `${[`- ${title(item)}: ${item.description}`, ...seeAlso(elsewhere)].join(' ')}\n`)
      .join('');
  return roleGroups(items)
    .flatMap((group) => [
      `## ${group.category}\n`,
      ...(group.items.length > 0 ? [list(group.items)] : []),
      ...group.roles.flatMap(({ heading, items: siblings, elsewhere }) => [
        `### ${heading}\n`,
        list(siblings),
        ...seeAlso(elsewhere).map((line) => `${line}\n`),
      ]),
    ])
    .join('\n');
}
