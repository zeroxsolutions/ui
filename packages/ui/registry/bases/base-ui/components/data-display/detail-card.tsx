import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * The details of one thing, such as inside a `HoverCardContent`. The consumer
 * composes the identity header from `Item` parts (`ItemMedia` for the picture,
 * `ItemTitle` for the name, `ItemDescription` for the line under it, `ItemFooter`
 * for an id) over `DetailCardSection`s.
 * @example
 * <DetailCard>
 *   <Item size="xs">
 *     <ItemMedia><Avatar /></ItemMedia>
 *     <ItemContent><ItemTitle>Ada Lovelace</ItemTitle><ItemDescription>Analyst</ItemDescription></ItemContent>
 *     <ItemFooter><code className="text-muted-foreground text-xs">ada@example.com</code></ItemFooter>
 *   </Item>
 *   {sections}
 * </DetailCard>
 */
function DetailCard({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return <div data-slot="detail-card" className={cn('cn-detail-card flex flex-col', className)} {...props} />;
}

/**
 * A titled section inside a `DetailCard`. Its heading row is an `Item`
 * holding an `ItemMedia` with a `DetailCardIndicator`, an `ItemTitle` and an
 * optional `ItemActions` value, over the detail lines:
 *
 *   <DetailCardSection>
 *     <Item size="xs">
 *       <ItemMedia><DetailCardIndicator tone="chart-2" /></ItemMedia>
 *       <ItemContent><ItemTitle>Time zone</ItemTitle></ItemContent>
 *       <ItemActions>UTC+1</ItemActions>
 *     </Item>
 *   </DetailCardSection>
 */
function DetailCardSection({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div data-slot="detail-card-section" className={cn('cn-detail-card-section flex flex-col', className)} {...props} />
  );
}

const detailCardIndicatorVariants = cva('cn-detail-card-indicator shrink-0', {
  variants: {
    tone: {
      muted: 'bg-muted-foreground',
      'chart-1': 'bg-chart-1',
      'chart-2': 'bg-chart-2',
      'chart-3': 'bg-chart-3',
      'chart-4': 'bg-chart-4',
      'chart-5': 'bg-chart-5',
    },
  },
  defaultVariants: { tone: 'muted' },
});

type DetailCardIndicatorProps = React.ComponentProps<'span'> & VariantProps<typeof detailCardIndicatorVariants>;

/** The accent bar beside a section title, in one of the theme's chart colours; `muted` when no `tone` is given. */
function DetailCardIndicator({ tone, className, ...props }: DetailCardIndicatorProps): React.ReactNode {
  return (
    <span
      data-slot="detail-card-indicator"
      aria-hidden
      className={cn(detailCardIndicatorVariants({ tone }), className)}
      {...props}
    />
  );
}

export { DetailCard, DetailCardIndicator, DetailCardSection };
export type { DetailCardIndicatorProps };
