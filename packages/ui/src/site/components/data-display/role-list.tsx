import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { roleGroups, type RoleEntry, type RoleItem } from '../../lib/role-groups';
import { HostLink } from '../navigation/host-link';

/** An item's title, a link to its page where it has one. */
function RoleListTitle({ item, className, ...props }: { item: RoleItem } & ComponentProps<'a'>): ReactNode {
  if (item.href === undefined) {
    return (
      <span data-slot="role-list-title" className={cn('cn-role-list-title', className)} {...props}>
        {item.title}
      </span>
    );
  }
  return (
    <HostLink
      data-slot="role-list-title"
      className={cn('cn-role-list-title underline', className)}
      {...props}
      href={item.href}
    >
      {item.title}
    </HostLink>
  );
}

function RoleListItems({
  items,
  className,
  ...props
}: { items: readonly RoleEntry[] } & ComponentProps<'ul'>): ReactNode {
  return (
    <ul data-slot="role-list-items" className={cn('cn-role-list-items grid sm:grid-cols-2', className)} {...props}>
      {items.map(({ item, elsewhere }) => (
        <li key={item.name} className="cn-role-list-item flex flex-col">
          <RoleListTitle item={item} />
          <span className="cn-role-list-description">{item.description}</span>
          <RoleListSeeAlso items={elsewhere} />
        </li>
      ))}
    </ul>
  );
}

/** The forms of a role that other categories hold, each a link beside its category; nothing where they hold none. */
function RoleListSeeAlso({
  items = [],
  className,
  ...props
}: { items?: readonly RoleItem[] } & ComponentProps<'p'>): ReactNode {
  if (items.length === 0) return null;
  return (
    <p data-slot="role-list-see-also" className={cn('cn-role-list-see-also', className)} {...props}>
      See also:{' '}
      {items.map((item, index) => (
        <span key={item.name}>
          {index > 0 ? ', ' : null}
          <RoleListTitle item={item} /> ({item.category})
        </span>
      ))}
    </p>
  );
}

interface RoleListProps extends ComponentProps<'div'> {
  items: readonly RoleItem[];
}

/**
 * Published items under their category, the forms of one role together under its name. The items with no
 * form of their role beside them come before the first role's name, so none reads as a form of it.
 */
function RoleList({ items, className, ...props }: RoleListProps): ReactNode {
  return (
    <div data-slot="role-list" className={cn('cn-role-list flex flex-col', className)} {...props}>
      {roleGroups(items).map((group) => (
        <section key={group.category} className="cn-role-list-section flex flex-col">
          <div className="cn-role-list-group flex flex-col">
            <h2 className="cn-role-list-category">{group.category}</h2>
            {group.items.length > 0 ? <RoleListItems items={group.items} /> : null}
          </div>
          {group.roles.map(({ role, heading, items: siblings, elsewhere }) => (
            <div key={role} className="cn-role-list-group flex flex-col">
              <h3 className="cn-role-list-heading">{heading}</h3>
              <RoleListItems items={siblings} />
              <RoleListSeeAlso items={elsewhere} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

export { RoleList };
