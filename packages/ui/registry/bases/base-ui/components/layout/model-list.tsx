'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { TrashIcon } from '@/registry/bases/base-ui/icons/lucide/trash-icon';
import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { Item, ItemActions, ItemContent, ItemMedia } from '@/registry/bases/base-ui/ui/item';
import { ScrollArea } from '@/registry/bases/base-ui/ui/scroll-area';
import { Skeleton } from '@/registry/bases/base-ui/ui/skeleton';

/**
 * The frame for a model list section: a `ModelListHeader` over a scrolling
 * `ModelListContent`. It owns no list state - it does not filter, group, sort
 * or paginate. Give it a height, such as `flex-1` in a column of one, so the
 * content scrolls.
 * @example
 * <ModelList>
 *   <ModelListHeader>
 *     <ModelListTitle>Model list</ModelListTitle>
 *     <ModelListAction>{search}</ModelListAction>
 *   </ModelListHeader>
 *   <ModelListContent>
 *     <ItemGroup>
 *       <Item size="sm" className={unavailable ? 'opacity-50' : undefined}>
 *         <ItemMedia><AiProviderIcon provider="openai" /></ItemMedia>
 *         <ItemContent><ItemTitle>GPT-4o</ItemTitle><ItemDescription>gpt-4o</ItemDescription></ItemContent>
 *         <ItemActions>
 *           <Switch checked={enabled} disabled={unavailable} onCheckedChange={setEnabled} />
 *           <ModelListRemoveButton onClick={remove} />
 *         </ItemActions>
 *       </Item>
 *     </ItemGroup>
 *   </ModelListContent>
 * </ModelList>
 */
function ModelList({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div
      data-slot="model-list"
      className={cn(
        'flex min-h-0 flex-col *:data-[slot=model-list-content]:min-h-0 *:data-[slot=model-list-content]:flex-1',
        className,
      )}
      {...props}
    />
  );
}

/** The row above the list: a title and trailing controls. A `TabsList` given `basis-full` takes a line of its own. */
function ModelListHeader({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div
      data-slot="model-list-header"
      className={cn('flex flex-wrap items-center gap-2 px-3 pt-3 *:data-[slot=model-list-title]:flex-1', className)}
      {...props}
    />
  );
}

/** The section's heading, growing to push the header's controls to its end. */
function ModelListTitle({ className, ...props }: React.ComponentProps<'h3'>): React.ReactNode {
  return <h3 data-slot="model-list-title" className={cn('cn-model-list-title', className)} {...props} />;
}

/** Trailing header controls - search, refresh and the like. */
function ModelListAction({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return <div data-slot="model-list-action" className={cn('flex shrink-0 items-center gap-2', className)} {...props} />;
}

/**
 * The scrolling region, a `ScrollArea` filling the rest of the frame: item
 * groups, an empty state or a `ModelListSkeleton`, stacked. An unavailable
 * model's `Item` takes `opacity-50` itself.
 */
function ModelListContent({ children, ...props }: React.ComponentProps<typeof ScrollArea>): React.ReactNode {
  return (
    <ScrollArea data-slot="model-list-content" {...props}>
      <div className="flex flex-col gap-4 py-3">{children}</div>
    </ScrollArea>
  );
}

/** The ghost remove button for one model item, labelled "Remove model" unless an `aria-label` is given; `children` replace its trash icon. */
function ModelListRemoveButton({
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  children,
  ...props
}: React.ComponentProps<typeof Button>): React.ReactNode {
  const { ref, handlers } = useAnimatedIcon();
  return (
    <Button
      data-slot="model-list-remove-button"
      aria-label="Remove model"
      variant="ghost"
      size="icon-sm"
      {...props}
      {...mergeProps<'button'>(handlers, { onPointerEnter, onPointerLeave, onFocus, onBlur })}
    >
      {children ?? <TrashIcon ref={ref} aria-hidden />}
    </Button>
  );
}

interface ModelListSkeletonProps extends React.ComponentProps<'div'> {
  /** Number of placeholder items. Defaults to 6. */
  count?: number;
}

/**
 * Placeholder items shown while a model list loads, each a small `Item` in the
 * shape of a model item: a media placeholder, two text lines and a trailing
 * control.
 */
function ModelListSkeleton({ count = 6, className, ...props }: ModelListSkeletonProps): React.ReactNode {
  return (
    <div data-slot="model-list-skeleton" className={cn('flex flex-col gap-2', className)} {...props}>
      {Array.from({ length: count }, (_, index) => (
        <Item key={index} data-slot="model-list-skeleton-item" size="sm">
          <ItemMedia variant="image">
            <Skeleton className="size-full" />
          </ItemMedia>
          <ItemContent>
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-56" />
          </ItemContent>
          <ItemActions>
            <Skeleton className="h-4 w-8" />
          </ItemActions>
        </Item>
      ))}
    </div>
  );
}

export {
  ModelList,
  ModelListAction,
  ModelListContent,
  ModelListHeader,
  ModelListRemoveButton,
  ModelListSkeleton,
  ModelListTitle,
};
export type { ModelListSkeletonProps };
