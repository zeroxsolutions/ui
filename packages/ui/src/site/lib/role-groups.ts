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

/** The forms of one role in one category, and those the list shows in its other categories. */
export interface RoleGroup {
  role: string;
  items: RoleItem[];
  elsewhere: RoleItem[];
}

/** A category of a components list: the items whose role no other item shares, then each role several items share. */
export interface RoleCategory {
  category: string;
  items: RoleItem[];
  roles: RoleGroup[];
}

/** The items by one of their words, each word's in the order they came. */
function groupBy(items: readonly RoleItem[], key: 'category' | 'role'): Map<string, RoleItem[]> {
  const groups = new Map<string, RoleItem[]>();
  for (const item of items) groups.set(item[key], [...(groups.get(item[key]) ?? []), item]);
  return groups;
}

/**
 * `items` by category and then by role, each in the order it first appears. A role is a group wherever another item
 * of the list carries it, in the same category or in another.
 */
export function roleGroups(items: readonly RoleItem[]): RoleCategory[] {
  const forms = groupBy(items, 'role');
  const isShared = ({ role }: RoleItem): boolean => role !== '' && (forms.get(role)?.length ?? 0) > 1;
  return [...groupBy(items, 'category')].map(([category, listed]) => ({
    category,
    items: listed.filter((item) => !isShared(item)),
    roles: [...groupBy(listed.filter(isShared), 'role')].map(([role, siblings]) => ({
      role,
      items: siblings,
      elsewhere: (forms.get(role) ?? []).filter((item) => item.category !== category),
    })),
  }));
}

/** A kebab word group as a heading: `data-display` reads `Data display`. */
export function kebabLabel(words: string): string {
  const label = words.replaceAll('-', ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}
