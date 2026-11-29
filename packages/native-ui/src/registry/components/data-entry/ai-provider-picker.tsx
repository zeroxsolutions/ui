import { Children, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';

/**
 * A responsive grid of the `AiProviderCard` tiles in its children: one column, two from the `sm` width and three
 * from `lg`. Each child takes a cell of its own, as tall as the tallest in its row, which a card given
 * `className="grow"` fills. A card's `AiProviderCardTrigger` picks its provider:
 *
 *   <AiProviderPicker>
 *     <AiProviderCard className="grow">
 *       <CardHeader><CardTitle>OpenAI</CardTitle></CardHeader>
 *       <AiProviderCardTrigger aria-label="Select OpenAI" onPress={() => setProvider('openai')} />
 *     </AiProviderCard>
 *   </AiProviderPicker>
 */
function AiProviderPicker({ children, ...props }: ComponentProps<typeof View>): ReactNode {
  return (
    <View {...props}>
      {/* A view has no grid: each tile's cell pads half the gap, and the row's negative margin takes the outer half back. */}
      <View className="-m-2 flex-row flex-wrap">
        {Children.map(children, (card) => (
          <View className="w-full p-2 sm:w-1/2 lg:w-1/3">{card}</View>
        ))}
      </View>
    </View>
  );
}

export { AiProviderPicker };
