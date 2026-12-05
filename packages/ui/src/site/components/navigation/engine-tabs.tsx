'use client';

import { Children, type ComponentProps, isValidElement, type ReactNode, Suspense } from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../registry/bases/base-ui/ui/tabs';
import { DEFAULT_NATIVE_ENGINE, NATIVE_ENGINE_LABELS } from '../../constants/native-engines';
import { usePlatformChoice } from '../../hooks/use-platform-choice';
import type { NativeEngine } from '../../types/native-engine';

type EngineTabsProps = Omit<ComponentProps<typeof Tabs>, 'value' | 'defaultValue' | 'onValueChange'>;

/**
 * What the React Native tab says per styling engine, NativeWind and Uniwind, as tabs. Every set on the page
 * selects the reader's engine, read from `?engine=`, else the last choice, and a press on any of them
 * writes the URL and moves them all. A set that holds no content for the engine selects its first content
 * part, and writes nothing. Without an `EngineTabsList` it draws one trigger per content part. Every panel
 * stays in the HTML, so a reader without script and a crawler get both.
 */
function EngineTabs({ children, ...props }: EngineTabsProps): ReactNode {
  // A part a server component passes reaches this client component as a lazy reference, never as the
  // function itself, so the parts are told apart by their props: a content part names its engine.
  const parts = Children.toArray(children).filter(isValidElement<Partial<EngineTabsContentProps>>);
  const engines = parts.flatMap((part) => (part.props.engine ? [part.props.engine] : []));
  const listed = parts.some((part) => !part.props.engine);
  const body = listed ? (
    children
  ) : (
    <>
      <EngineTabsList>
        {engines.map((engine) => (
          <EngineTabsTrigger key={engine} engine={engine} />
        ))}
      </EngineTabsList>
      {children}
    </>
  );
  const selected = (choice: NativeEngine): NativeEngine => (engines.includes(choice) ? choice : (engines[0] ?? choice));

  return (
    // Until the search params are read on the client, a statically rendered page shows the default.
    <Suspense
      fallback={
        <Tabs data-slot="engine-tabs" {...props} value={selected(DEFAULT_NATIVE_ENGINE)}>
          {body}
        </Tabs>
      }
    >
      <EngineTabsFromUrl {...props} selected={selected}>
        {body}
      </EngineTabsFromUrl>
    </Suspense>
  );
}

interface EngineTabsFromUrlProps extends EngineTabsProps {
  /** The tab this set selects for the page's choice. */
  selected: (choice: NativeEngine) => NativeEngine;
}

function EngineTabsFromUrl({ selected, ...props }: EngineTabsFromUrlProps): ReactNode {
  const { engine, choose } = usePlatformChoice();
  return (
    <Tabs
      data-slot="engine-tabs"
      {...props}
      value={selected(engine)}
      onValueChange={(value: NativeEngine) => choose({ engine: value })}
    />
  );
}

function EngineTabsList(props: Omit<ComponentProps<typeof TabsList>, 'variant'>): ReactNode {
  return <TabsList data-slot="engine-tabs-list" variant="line" {...props} />;
}

interface EngineTabsTriggerProps extends Omit<ComponentProps<typeof TabsTrigger>, 'value'> {
  engine: NativeEngine;
  /** The tab's name; the engine's own name when omitted. */
  children?: ReactNode;
}

function EngineTabsTrigger({ engine, children, ...props }: EngineTabsTriggerProps): ReactNode {
  return (
    <TabsTrigger data-slot="engine-tabs-trigger" {...props} value={engine}>
      {children ?? NATIVE_ENGINE_LABELS[engine]}
    </TabsTrigger>
  );
}

interface EngineTabsContentProps extends Omit<ComponentProps<typeof TabsContent>, 'value' | 'keepMounted'> {
  engine: NativeEngine;
}

function EngineTabsContent({ engine, ...props }: EngineTabsContentProps): ReactNode {
  return <TabsContent data-slot="engine-tabs-content" {...props} value={engine} keepMounted />;
}

export { EngineTabs, EngineTabsContent, EngineTabsList, EngineTabsTrigger };
