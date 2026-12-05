/**
 * The roles whose items a sidebar's list scatters: those that come back, under one `---Separator---`, after an item
 * of another role, as `<separator>: <role>`. `roles` is each listed item's role by its name.
 */
export function scatteredRoles(pages: readonly string[], roles: ReadonlyMap<string, string>): string[] {
  const scattered: string[] = [];
  let section = '';
  let seen = new Set<string>();
  let last = '';
  for (const page of pages) {
    const separator = /^---(.*)---$/.exec(page);
    if (separator) {
      section = separator[1];
      seen = new Set();
      last = '';
      continue;
    }
    const role = roles.get(page) ?? '';
    if (role !== '' && role !== last && seen.has(role)) scattered.push(`${section}: ${role}`);
    seen.add(role);
    last = role;
  }
  return scattered;
}
