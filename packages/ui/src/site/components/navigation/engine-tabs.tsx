'use client';

import type { ComponentProps, ReactNode } from 'react';

import { TabsContent, TabsList, TabsTrigger } from '../../../../registry/bases/base-ui/ui/tabs';
import { NATIVE_ENGINE_LABELS } from '../../constants/native-engines';
import type { NativeEngine } from '../../types/native-engine';
import { ChoiceTabs } from './choice-tabs';

type EngineTabsProps = Omit<ComponentProps<typeof ChoiceTabs>, 'field' | 'family' | 'list' | 'data-slot'>;

/**
 * What the React Native tab says per styling engine, NativeWind and Uniwind, as tabs. Every set on the page
 * selects the reader's engine, read from `?engine=`, else the last choice, and a press on any of them
 * chooses React Native with that engine, writes the URL and moves them all. A set that holds no content for the engine selects its first content
 * part, and writes nothing. Without an `EngineTabsList` it draws one trigger per content part; a child that
 * is neither a content part nor a list throws. Every panel stays in the HTML, so a reader without script and
 * a crawler get both.
 */
function EngineTabs(props: EngineTabsProps): ReactNode {
  return (
    <ChoiceTabs
      field="engine"
      family="EngineTabs"
      data-slot="engine-tabs"
      list={(engines) => (
        <EngineTabsList>
          {engines.map((engine) => (
            <EngineTabsTrigger key={engine} engine={engine as NativeEngine} />
          ))}
        </EngineTabsList>
      )}
      {...props}
    />
  );
}

/** The row of a set's triggers, written by hand only to give a trigger other words than its engine's name. */
function EngineTabsList(props: Omit<ComponentProps<typeof TabsList>, 'variant'>): ReactNode {
  return <TabsList data-slot="engine-tabs-list" variant="line" {...props} />;
}

interface EngineTabsTriggerProps extends Omit<ComponentProps<typeof TabsTrigger>, 'value'> {
  engine: NativeEngine;
  /** The tab's name; the engine's own name when omitted. */
  children?: ReactNode;
}

/** The tab that selects `engine` in every set on the page. */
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

/**
 * What the page says for `engine`; it stays in the HTML while another tab is selected, and a link to a heading in it
 * opens it.
 */
function EngineTabsContent({ engine, ...props }: EngineTabsContentProps): ReactNode {
  return <TabsContent data-slot="engine-tabs-content" data-engine={engine} {...props} value={engine} keepMounted />;
}

export { EngineTabs, EngineTabsContent, EngineTabsList, EngineTabsTrigger };
