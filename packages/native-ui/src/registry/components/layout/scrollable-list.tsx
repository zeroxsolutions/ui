import type { ComponentProps, ComponentPropsWithRef, ReactNode } from 'react';
import { View } from 'react-native';
import { cn } from '../../lib/utils';
import { ScrollArea } from '../../ui/scroll-area';
import { Text } from '../../ui/text';

/**
 * A list that scrolls under its header: a `ScrollableListHeader` over a scrolling `ScrollableListContent`. It owns no
 * list state; it does not filter, group, sort or paginate. Give it a height, such as `flex-1` in a column of one, so
 * the content scrolls.
 *
 *   <ScrollableList>
 *     <ScrollableListHeader>
 *       <ScrollableListTitle>Invoices</ScrollableListTitle>
 *       <ScrollableListAction>{search}</ScrollableListAction>
 *     </ScrollableListHeader>
 *     <ScrollableListContent>
 *       <ItemGroup>
 *         <Item size="sm">
 *           <ItemContent><ItemTitle>March 2026</ItemTitle></ItemContent>
 *           <ItemActions>{remove}</ItemActions>
 *         </Item>
 *       </ItemGroup>
 *     </ScrollableListContent>
 *   </ScrollableList>
 */
function ScrollableList({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return <View className={cn('min-h-0 flex-col', className)} {...props} />;
}

/**
 * The row above the list: a title and trailing controls, wrapping onto a second line when they do not fit. A
 * `TabsList` placed in it takes a line of its own when given `basis-full`.
 */
function ScrollableListHeader({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return <View className={cn('cn-scrollable-list-header flex-row flex-wrap items-center', className)} {...props} />;
}

/** The list's heading, announced as a heading, growing to push the header's controls to its end. */
function ScrollableListTitle({ className, ...props }: ComponentPropsWithRef<typeof Text>): ReactNode {
  return <Text role="heading" className={cn('cn-scrollable-list-title/text flex-1', className)} {...props} />;
}

/** Trailing header controls, such as a search field or a refresh button. */
function ScrollableListAction({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return <View className={cn('cn-scrollable-list-action shrink-0 flex-row items-center', className)} {...props} />;
}

/**
 * The scrolling region, a ScrollArea filling the rest of the frame: item groups, an empty state or the
 * placeholders of a list that loads, stacked.
 */
function ScrollableListContent({ className, children, ...props }: ComponentProps<typeof ScrollArea>): ReactNode {
  return (
    <ScrollArea className={cn('min-h-0 flex-1', className)} {...props}>
      <View className="cn-scrollable-list-content flex-col">{children}</View>
    </ScrollArea>
  );
}

export { ScrollableList, ScrollableListAction, ScrollableListContent, ScrollableListHeader, ScrollableListTitle };
