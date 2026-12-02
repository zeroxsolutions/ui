import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';
import { ScrollArea } from '@/registry/bases/base-ui/ui/scroll-area';

/**
 * A list that scrolls under its header: a `ScrollableListHeader` over a scrolling
 * `ScrollableListContent`. It owns no list state - it does not filter, group, sort
 * or paginate. Give it a height, such as `flex-1` in a column of one, so the
 * content scrolls.
 * @example
 * <ScrollableList>
 *   <ScrollableListHeader>
 *     <ScrollableListTitle>Invoices</ScrollableListTitle>
 *     <ScrollableListAction>{search}</ScrollableListAction>
 *   </ScrollableListHeader>
 *   <ScrollableListContent>
 *     <ItemGroup>
 *       <Item size="sm">
 *         <ItemContent><ItemTitle>March 2026</ItemTitle><ItemDescription>Paid</ItemDescription></ItemContent>
 *         <ItemActions>{remove}</ItemActions>
 *       </Item>
 *     </ItemGroup>
 *   </ScrollableListContent>
 * </ScrollableList>
 */
function ScrollableList({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div
      data-slot="scrollable-list"
      className={cn(
        'flex min-h-0 flex-col *:data-[slot=scrollable-list-content]:min-h-0 *:data-[slot=scrollable-list-content]:flex-1',
        className,
      )}
      {...props}
    />
  );
}

/** The row above the list: a title and trailing controls. A `TabsList` given `basis-full` takes a line of its own. */
function ScrollableListHeader({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div
      data-slot="scrollable-list-header"
      className={cn(
        'cn-scrollable-list-header flex flex-wrap items-center *:data-[slot=scrollable-list-title]:flex-1',
        className,
      )}
      {...props}
    />
  );
}

/** The list's heading, growing to push the header's controls to its end. */
function ScrollableListTitle({ className, ...props }: React.ComponentProps<'h3'>): React.ReactNode {
  return <h3 data-slot="scrollable-list-title" className={cn('cn-scrollable-list-title', className)} {...props} />;
}

/** Trailing header controls - search, refresh and the like. */
function ScrollableListAction({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div
      data-slot="scrollable-list-action"
      className={cn('cn-scrollable-list-action flex shrink-0 items-center', className)}
      {...props}
    />
  );
}

/**
 * The scrolling region, a `ScrollArea` filling the rest of the frame: item
 * groups, an empty state or the placeholders of a list that loads, stacked.
 */
function ScrollableListContent({ children, ...props }: React.ComponentProps<typeof ScrollArea>): React.ReactNode {
  return (
    <ScrollArea data-slot="scrollable-list-content" {...props}>
      <div className="cn-scrollable-list-content flex flex-col">{children}</div>
    </ScrollArea>
  );
}

export { ScrollableList, ScrollableListAction, ScrollableListContent, ScrollableListHeader, ScrollableListTitle };
