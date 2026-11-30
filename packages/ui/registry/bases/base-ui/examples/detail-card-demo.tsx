import type { ReactNode } from 'react';

import {
  DetailCard,
  DetailCardIndicator,
  DetailCardSection,
} from '@/registry/bases/base-ui/components/data-display/detail-card';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemMedia,
  ItemTitle,
} from '@/registry/bases/base-ui/ui/item';
import { AiProviderIcon } from '@zeroxsolutions/icons/ai-provider-icon';

/** The details of one AI model: its identity header over two sections, context length and pricing. */
function DetailCardDemo(): ReactNode {
  return (
    <DetailCard className="w-full max-w-sm">
      <Item size="xs">
        <ItemMedia>
          <AiProviderIcon provider="openai" type="avatar" size={32} />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>GPT-4o</ItemTitle>
          <ItemDescription>OpenAI</ItemDescription>
        </ItemContent>
        <ItemFooter>
          <code className="text-muted-foreground text-xs">gpt-4o</code>
        </ItemFooter>
      </Item>
      <DetailCardSection>
        <Item size="xs">
          <ItemMedia>
            <DetailCardIndicator tone="chart-2" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Context length</ItemTitle>
          </ItemContent>
          <ItemActions>128K tokens</ItemActions>
        </Item>
      </DetailCardSection>
      <DetailCardSection>
        <Item size="xs">
          <ItemMedia>
            <DetailCardIndicator tone="chart-3" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Pricing</ItemTitle>
          </ItemContent>
          <ItemActions>$5.00 / 1M tokens</ItemActions>
        </Item>
      </DetailCardSection>
    </DetailCard>
  );
}

export { DetailCardDemo };
