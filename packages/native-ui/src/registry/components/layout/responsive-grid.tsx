import { Children, isValidElement, type ComponentPropsWithRef, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { cn } from '../../lib/utils';

/** Tailwind's `sm` and `lg` widths, where the web's grid takes its second and third column. */
const RESPONSIVE_GRID_COLUMNS_FROM: readonly (readonly [width: number, columns: number])[] = [
  [1024, 3],
  [640, 2],
];

/**
 * A grid of its children: one column, two from the `sm` width and three from `lg`. Each child takes a cell of its
 * own, as tall as the tallest in its row, which a child given `className="grow"` fills:
 *
 *   <ResponsiveGrid>
 *     <Card className="grow">{first}</Card>
 *     <Card className="grow">{second}</Card>
 *   </ResponsiveGrid>
 *
 * The cells sit in one wrapping row, so a child keeps its place in the tree, and its state, when the window crosses a
 * width and the columns change.
 */
function ResponsiveGrid({ children, className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  const { width } = useWindowDimensions();
  const columns = RESPONSIVE_GRID_COLUMNS_FROM.find(([from]) => width >= from)?.[1] ?? 1;
  const cells = Children.toArray(children);
  const empty = (columns - (cells.length % columns)) % columns;
  // A view has no grid, and the style's gap is a class whose width no code reads. A basis of one share more than the
  // columns leaves the gaps room, so exactly `columns` cells fit a line, and growing shares what is left equally; a
  // short last row keeps empty cells, so its cells are as wide as the rest.
  const cell = { flexBasis: `${100 / (columns + 1)}%`, flexGrow: 1 } as const;
  return (
    <View className={cn('cn-responsive-grid flex-row flex-wrap', className)} {...props}>
      {cells.map((child, at) => (
        <View key={isValidElement(child) && child.key !== null ? child.key : at} style={cell}>
          {child}
        </View>
      ))}
      {Array.from({ length: empty }, (_, at) => (
        <View key={`empty-${at}`} style={cell} />
      ))}
    </View>
  );
}

export { ResponsiveGrid };
