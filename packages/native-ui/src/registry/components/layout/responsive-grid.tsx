import { Children, type ComponentProps, type ReactNode } from 'react';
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
 */
function ResponsiveGrid({ children, className, ...props }: ComponentProps<typeof View>): ReactNode {
  const { width } = useWindowDimensions();
  const columns = RESPONSIVE_GRID_COLUMNS_FROM.find(([from]) => width >= from)?.[1] ?? 1;
  const cells = Children.toArray(children);
  const rows = Array.from({ length: Math.ceil(cells.length / columns) }, (_, row) =>
    cells.slice(row * columns, (row + 1) * columns),
  );
  // A view has no grid, and a gap beside cells a fraction wide would push the last onto the next line, so each row
  // holds its columns as equal shares of what the style's gap leaves; a short last row keeps empty shares.
  return (
    <View className={cn('cn-responsive-grid flex-col', className)} {...props}>
      {rows.map((row, at) => (
        <View key={at} className="cn-responsive-grid flex-row">
          {Array.from({ length: columns }, (_, column) => (
            <View key={column} className="flex-1">
              {row[column]}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export { ResponsiveGrid };
