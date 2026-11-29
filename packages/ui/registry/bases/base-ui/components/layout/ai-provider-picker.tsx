import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * A responsive grid of the `AiProviderCard` tiles in its children: one column, two from `sm` and three from `lg`.
 * A card's `AiProviderCardTrigger` picks its provider:
 *
 *   <AiProviderPicker>
 *     <AiProviderCard>
 *       <CardHeader><CardTitle>OpenAI</CardTitle></CardHeader>
 *       <AiProviderCardTrigger aria-label="Select OpenAI" onClick={() => setProvider('openai')} />
 *     </AiProviderCard>
 *   </AiProviderPicker>
 */
function AiProviderPicker({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div
      data-slot="ai-provider-picker"
      className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3', className)}
      {...props}
    />
  );
}

export { AiProviderPicker };
