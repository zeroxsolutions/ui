import { Children, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';

/**
 * A grid of its children: one column, two from the `sm` width and three from `lg`. Each child takes a cell of its
 * own, as tall as the tallest in its row, which a child given `className="grow"` fills:
 *
 *   <ResponsiveGrid>
 *     <Card className="grow">{first}</Card>
 *     <Card className="grow">{second}</Card>
 *   </ResponsiveGrid>
 */
function ResponsiveGrid({ children, ...props }: ComponentProps<typeof View>): ReactNode {
  return (
    <View {...props}>
      {/* A view has no grid: each child's cell pads half the gap, and the row's negative margin takes the outer half back. */}
      <View className="-m-2 flex-row flex-wrap">
        {Children.map(children, (child) => (
          <View className="w-full p-2 sm:w-1/2 lg:w-1/3">{child}</View>
        ))}
      </View>
    </View>
  );
}

export { ResponsiveGrid };
