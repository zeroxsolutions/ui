import { AiProviderIcon } from '@zeroxsolutions/icons/ai-provider-icon';
import type { ReactNode } from 'react';

import {
  AiProviderCard,
  AiProviderCardDescription,
  AiProviderCardLabel,
  AiProviderCardTrigger,
} from '@/registry/bases/base-ui/components/data-display/ai-provider-card';
import { AiProviderPicker } from '@/registry/bases/base-ui/components/data-entry/ai-provider-picker';
import { CardFooter, CardHeader, CardTitle } from '@/registry/bases/base-ui/ui/card';

const AI_PROVIDER_PICKER_DEMO_ENTRIES = [
  {
    provider: 'openai',
    name: 'OpenAI',
    description: 'GPT reasoning and chat models for general-purpose assistance.',
    meta: '12 models',
  },
  {
    provider: 'claude',
    name: 'Anthropic Claude',
    description: 'Claude models for long-context reasoning and tool use.',
    meta: '8 models',
  },
  {
    provider: 'gemini',
    name: 'Google Gemini',
    description: 'Multimodal Gemini models for text, image, and audio.',
    meta: '6 models',
  },
  {
    provider: 'deepseek',
    name: 'DeepSeek',
    description: 'Cost-efficient chat and reasoning models.',
    meta: '4 models',
  },
  {
    provider: 'mistral',
    name: 'Mistral',
    description: 'Open-weight chat and embedding models.',
    meta: '7 models',
  },
  {
    provider: 'grok',
    name: 'xAI Grok',
    description: 'Grok models for real-time-grounded chat.',
    meta: '3 models',
  },
];

/** The AiProviderPicker over a card per provider, each with the provider's mark beside its name. */
function AiProviderPickerDemo(): ReactNode {
  return (
    <div className="w-full">
      <AiProviderPicker>
        {AI_PROVIDER_PICKER_DEMO_ENTRIES.map((entry) => (
          <AiProviderCard key={entry.provider}>
            <CardHeader>
              <CardTitle>
                <span className="flex items-center gap-2.5">
                  <AiProviderIcon provider={entry.provider} type="avatar" size={32} />
                  <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                </span>
              </CardTitle>
              <AiProviderCardDescription>{entry.description}</AiProviderCardDescription>
            </CardHeader>
            <CardFooter className="mt-auto">
              <AiProviderCardLabel>{entry.meta}</AiProviderCardLabel>
            </CardFooter>
            <AiProviderCardTrigger aria-label={`Select ${entry.name}`} />
          </AiProviderCard>
        ))}
      </AiProviderPicker>
    </div>
  );
}

export { AiProviderPickerDemo };
