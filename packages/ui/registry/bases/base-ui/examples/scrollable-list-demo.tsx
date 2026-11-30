'use client';

import { AiProviderIcon } from '@zeroxsolutions/icons/ai-provider-icon';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';

import {
  ScrollableList,
  ScrollableListAction,
  ScrollableListContent,
  ScrollableListHeader,
  ScrollableListTitle,
} from '@/registry/bases/base-ui/components/layout/scrollable-list';
import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { TrashIcon } from '@/registry/bases/base-ui/icons/lucide/trash-icon';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { Card } from '@/registry/bases/base-ui/ui/card';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/registry/bases/base-ui/ui/item';
import { Skeleton } from '@/registry/bases/base-ui/ui/skeleton';
import { Switch } from '@/registry/bases/base-ui/ui/switch';

interface ModelEntry {
  id: string;
  provider: string;
  title: string;
  description: string;
  enabled: boolean;
}

const INITIAL_MODELS: ModelEntry[] = [
  { id: 'gpt-4o', provider: 'openai', title: 'GPT-4o', description: 'gpt-4o', enabled: true },
  { id: 'claude-opus', provider: 'claude', title: 'Claude Opus', description: 'claude-opus-4-5', enabled: true },
  { id: 'gemini-pro', provider: 'gemini', title: 'Gemini Pro', description: 'gemini-2.5-pro', enabled: false },
];

/** The ghost button that removes one row, named by its `aria-label`; its trash plays while it holds the pointer or the focus. */
function ScrollableListDemoRemoveButton({ ...props }: Omit<ComponentProps<typeof Button>, 'children'>): ReactNode {
  const { ref, handlers } = useAnimatedIcon();
  return (
    <Button data-slot="scrollable-list-demo-remove-button" variant="ghost" size="icon-sm" {...handlers} {...props}>
      <TrashIcon ref={ref} aria-hidden />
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
    <div data-slot="scrollable-list-demo-skeleton" className="flex flex-col gap-2">
      {Array.from({ length: count }, (_, index) => (
        <Item key={index} data-slot="scrollable-list-demo-skeleton-item" size="sm">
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
    </div>
  );
}

/**
 * A list of three AI models, one unavailable, each toggleable and removable; its header shows the list as it loads. A
 * removed row hands its focus to the next row's button, else the previous row's, else the title.
 */
function ScrollableListDemo(): ReactNode {
  const [models, setModels] = useState(INITIAL_MODELS);
  const [loading, setLoading] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const removeButtons = useRef(new Map<string, HTMLElement>());

  const remove = (index: number): void => {
    const neighbour = models[index + 1] ?? models[index - 1];
    const next = neighbour && removeButtons.current.get(neighbour.id);
    (next ?? title.current)?.focus();
    setModels(models.filter((_, position) => position !== index));
  };
  const total = models.length === 1 ? '1 model' : `${models.length} models`;

  return (
    <Card className="h-72 w-full">
      <ScrollableList className="flex-1">
        <ScrollableListHeader>
          <ScrollableListTitle ref={title} tabIndex={-1}>
            Models
          </ScrollableListTitle>
          <ScrollableListAction>
            <span role="status" className="text-muted-foreground text-xs">
              {loading ? 'Loading models' : total}
            </span>
            <Button variant="ghost" size="xs" onClick={() => setLoading((current) => !current)}>
              {loading ? 'Show models' : 'Show loading'}
            </Button>
          </ScrollableListAction>
        </ScrollableListHeader>
        <ScrollableListContent aria-busy={loading}>
          {loading ? (
            <ScrollableListDemoSkeleton count={INITIAL_MODELS.length} />
          ) : models.length === 0 ? (
            <p className="text-muted-foreground px-3 text-sm">No models</p>
          ) : (
            <ItemGroup>
              {models.map((model, index) => (
                <Item key={model.id} size="sm" className={model.enabled ? undefined : 'opacity-50'}>
                  <ItemMedia>
                    <AiProviderIcon provider={model.provider} type="avatar" size={24} />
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
                      ref={(button: HTMLElement | null) => {
                        if (button) removeButtons.current.set(model.id, button);
                        return () => {
                          removeButtons.current.delete(model.id);
                        };
                      }}
                      onClick={() => remove(index)}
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
