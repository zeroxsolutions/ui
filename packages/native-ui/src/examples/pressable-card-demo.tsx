import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import {
  PressableCard,
  PressableCardAction,
  PressableCardDescription,
  PressableCardLabel,
  PressableCardTrigger,
} from '@/components/data-display/pressable-card';
import { CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';

const PROVIDERS = [
  {
    name: 'OpenAI',
    description: 'GPT reasoning and chat models for general-purpose assistance.',
    status: 'online' as const,
    note: '12 models',
  },
  {
    name: 'Local model',
    description: 'Runs on this machine, no network required.',
    status: 'idle' as const,
    note: 'Starting up',
  },
];

/** Two AI providers as cards, one online and one idle, each toggled on its own and reporting the last one pressed. */
function PressableCardDemo(): ReactNode {
  const [selected, setSelected] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({ OpenAI: true, 'Local model': false });

  return (
    <View className="w-full gap-3">
      <View className="gap-4">
        {PROVIDERS.map((provider) => (
          <PressableCard key={provider.name}>
            <CardHeader>
              <CardTitle>{provider.name}</CardTitle>
              <PressableCardDescription>{provider.description}</PressableCardDescription>
            </CardHeader>
            <CardFooter className="mt-auto justify-between">
              <PressableCardLabel tone={provider.status}>{provider.note}</PressableCardLabel>
              <PressableCardAction>
                <Switch
                  size="sm"
                  aria-label={`Enable ${provider.name}`}
                  checked={enabled[provider.name] ?? false}
                  onCheckedChange={(checked) => setEnabled((current) => ({ ...current, [provider.name]: checked }))}
                />
              </PressableCardAction>
            </CardFooter>
            <PressableCardTrigger aria-label={`Select ${provider.name}`} onPress={() => setSelected(provider.name)} />
          </PressableCard>
        ))}
      </View>
      <Text className="text-muted-foreground text-sm">
        {selected ? `Selected: ${selected}` : 'No provider selected'}
      </Text>
    </View>
  );
}

export { PressableCardDemo };
