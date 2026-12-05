import { Sparkles } from 'lucide-react-native';
import { useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, View, type HostInstance } from 'react-native';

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

/** What the header reads while the list loads, shown and announced. */
const LOADING_TEXT = 'Loading models';

/** What stands in the place of the rows once none is left, shown and announced. */
const EMPTY_TEXT = 'No models';

/** The number of rows in words. */
function countText(count: number): string {
  return count === 1 ? '1 model' : `${count} models`;
}

/** Lets script focus a Text on the web; a screen reader reaches one without it on iOS and Android. */
const SCRIPT_FOCUSABLE = Platform.OS === 'web' ? { tabIndex: -1 } : {};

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

/** Moves a screen reader's focus to an element; on the web, which has one focus for both, the keyboard's. */
function focusOn(element: HostInstance | null | undefined): void {
  if (!element) return;
  if (Platform.OS === 'web') element.focus();
  else AccessibilityInfo.sendAccessibilityEvent(element, 'focus');
}

/**
 * A list of three AI models, one unavailable, each toggleable and removable; its header shows the list as it loads. A
 * removed row hands its focus to the next row's button, else the previous row's, else the title.
 */
function ScrollableListDemo(): ReactNode {
  const [models, setModels] = useState(INITIAL_MODELS);
  const [loading, setLoading] = useState(false);
  const title = useRef<ComponentRef<typeof ScrollableListTitle>>(null);
  const removeButtons = useRef(new Map<string, HostInstance>());

  const remove = (index: number): void => {
    const neighbour = models[index + 1] ?? models[index - 1];
    focusOn((neighbour && removeButtons.current.get(neighbour.id)) ?? title.current);
    const left = models.filter((_, position) => position !== index);
    setModels(left);
    // Queued, because VoiceOver cuts a plain announcement off to speak the element the focus moved to.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(left.length === 0 ? EMPTY_TEXT : countText(left.length), {
        queue: true,
      });
    }
  };

  const total = countText(models.length);
  const toggleLoading = (): void => {
    setLoading(!loading);
    // A live region is Android's and the web's alone; iOS announces only what it is told to.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(loading ? total : LOADING_TEXT);
  };

  return (
    <Card className="h-72 w-full">
      <ScrollableList className="flex-1">
        <ScrollableListHeader>
          <ScrollableListTitle ref={title} {...SCRIPT_FOCUSABLE}>
            Models
          </ScrollableListTitle>
          <ScrollableListAction>
            <Text accessibilityLiveRegion="polite" className="text-muted-foreground text-xs">
              {loading ? LOADING_TEXT : total}
            </Text>
            <Button variant="ghost" size="xs" onPress={toggleLoading}>
              <Text>{loading ? 'Show models' : 'Show loading'}</Text>
            </Button>
          </ScrollableListAction>
        </ScrollableListHeader>
        <ScrollableListContent testID="content" aria-busy={loading}>
          {loading ? (
            <ScrollableListDemoSkeleton count={INITIAL_MODELS.length} />
          ) : models.length === 0 ? (
            <Text className="text-muted-foreground px-3 text-sm">{EMPTY_TEXT}</Text>
          ) : (
            <ItemGroup>
              {models.map((model, index) => (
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
                      ref={(button) => {
                        if (button) removeButtons.current.set(model.id, button);
                        return () => {
                          removeButtons.current.delete(model.id);
                        };
                      }}
                      onPress={() => remove(index)}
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
