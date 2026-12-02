import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { View } from 'react-native';
import { cn } from '../../lib/utils';

/**
 * The details of one thing, such as inside a HoverCardContent. Compose the identity header from Item parts
 * (`ItemMedia` for the picture, `ItemTitle` for the name, `ItemDescription` for the line under it, `ItemFooter` for
 * an id) over `DetailCardSection`s:
 *
 *   <DetailCard>
 *     <Item size="xs">
 *       <ItemMedia><Avatar /></ItemMedia>
 *       <ItemContent><ItemTitle>Ada Lovelace</ItemTitle><ItemDescription>Analyst</ItemDescription></ItemContent>
 *       <ItemFooter><Text className="text-muted-foreground font-mono text-xs">ada@example.com</Text></ItemFooter>
 *     </Item>
 *     {sections}
 *   </DetailCard>
 */
function DetailCard({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return <View className={cn('cn-detail-card flex-col', className)} {...props} />;
}

/**
 * A titled section inside a `DetailCard`. Its heading row is an Item holding an `ItemMedia` with a
 * `DetailCardIndicator`, an `ItemTitle` and an optional `ItemActions` value, over the detail lines:
 *
 *   <DetailCardSection>
 *     <Item size="xs">
 *       <ItemMedia><DetailCardIndicator tone="chart-2" /></ItemMedia>
 *       <ItemContent><ItemTitle>Time zone</ItemTitle></ItemContent>
 *       <ItemActions><Text>UTC+1</Text></ItemActions>
 *     </Item>
 *   </DetailCardSection>
 */
function DetailCardSection({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return <View className={cn('cn-detail-card-section flex-col', className)} {...props} />;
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

type DetailCardIndicatorProps = ComponentPropsWithRef<typeof View> & VariantProps<typeof detailCardIndicatorVariants>;

/**
 * The accent bar beside a section title, in one of the theme's chart colours, or `muted` when no `tone` is
 * given. Decorative: it is hidden from a screen reader, which reads the title beside it.
 */
function DetailCardIndicator({ tone, className, ...props }: DetailCardIndicatorProps): ReactNode {
  return <View aria-hidden className={cn(detailCardIndicatorVariants({ tone }), className)} {...props} />;
}

export { DetailCard, DetailCardIndicator, DetailCardSection };
export type { DetailCardIndicatorProps };
