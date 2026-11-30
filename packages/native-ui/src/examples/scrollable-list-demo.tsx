import { Sparkles } from 'lucide-react-native';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';

import { TrashIcon } from '@/components/general/lucide/trash-icon';
import {
  ScrollableList,
  ScrollableListAction,
  ScrollableListContent,
  ScrollableListHeader,
  ScrollableListTitle,
} from '@/components/layout/scrollable-list';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { iconTrigger, type IconHandle } from '@/lib/icon-motion';

interface ModelEntry {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

const INITIAL_MODELS: ModelEntry[] = [
  { id: 'gpt-4o', title: 'GPT-4o', description: 'gpt-4o', enabled: true },
  { id: 'claude-opus', title: 'Claude Opus', description: 'claude-opus-4-5', enabled: true },
  { id: 'gemini-pro', title: 'Gemini Pro', description: 'gemini-2.5-pro', enabled: false },
];

/** The ghost button that removes one row, named by its `aria-label`; its trash plays as it is pressed in or focused. */
function ScrollableListDemoRemoveButton(props: Omit<ComponentProps<typeof Button>, 'children'>): ReactNode {
  const icon = useRef<IconHandle>(null);
  return (
    <Button variant="ghost" size="icon-sm" {...iconTrigger([icon], {})} {...props}>
      <Icon as={TrashIcon} ref={icon} />
    </Button>
  );
}

interface ScrollableListDemoSkeletonProps {
  /** How many rows to stand in for. */
  count: number;
}

/** A placeholder in the shape of each row, drawn while the list loads: a mark, two text lines and a trailing control. */
function ScrollableListDemoSkeleton({ count }: ScrollableListDemoSkeletonProps): ReactNode {
  return (
    <View testID="loading" className="flex-col gap-2">
      {Array.from({ length: count }, (_, index) => (
        <Item key={index} size="sm">
          <ItemMedia variant="image">
            <Skeleton className="size-full" />
          </ItemMedia>
          <ItemContent>
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-56" />
          </ItemContent>
          <ItemActions>
            <Skeleton className="h-4 w-8" />
          </ItemActions>
        </Item>
      ))}
    </View>
  );
}

/** A list of three AI models, one unavailable, each toggleable and removable; its header shows the list as it loads. */
function ScrollableListDemo(): ReactNode {
  const [models, setModels] = useState(INITIAL_MODELS);
  const [loading, setLoading] = useState(false);

  return (
    <Card className="h-72 w-full">
      <ScrollableList className="flex-1">
        <ScrollableListHeader>
          <ScrollableListTitle>Models</ScrollableListTitle>
          <ScrollableListAction>
            <Text className="text-muted-foreground text-xs">{`${models.length} models`}</Text>
            <Button variant="ghost" size="xs" onPress={() => setLoading((current) => !current)}>
              <Text>{loading ? 'Show models' : 'Show loading'}</Text>
            </Button>
          </ScrollableListAction>
        </ScrollableListHeader>
        <ScrollableListContent>
          {loading ? (
            <ScrollableListDemoSkeleton count={models.length} />
          ) : (
            <ItemGroup>
              {models.map((model) => (
                <Item key={model.id} size="sm" className={model.enabled ? undefined : 'opacity-50'}>
                  <ItemMedia variant="icon">
                    <Icon as={Sparkles} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{model.title}</ItemTitle>
                    <ItemDescription>{model.description}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Switch
                      aria-label={`Enable ${model.title}`}
                      checked={model.enabled}
                      onCheckedChange={(checked) =>
                        setModels((current) =>
                          current.map((entry) => (entry.id === model.id ? { ...entry, enabled: checked } : entry)),
                        )
                      }
                    />
                    <ScrollableListDemoRemoveButton
                      aria-label={`Remove ${model.title}`}
                      onPress={() => setModels((current) => current.filter((entry) => entry.id !== model.id))}
                    />
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
        </ScrollableListContent>
      </ScrollableList>
    </Card>
  );
}

export { ScrollableListDemo };
