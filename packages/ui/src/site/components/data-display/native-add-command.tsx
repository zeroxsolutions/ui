'use client';

import { type ComponentProps, type ReactNode, Suspense } from 'react';

import { ShadcnCliTabs } from '../../../../registry/bases/base-ui/components/data-display/shadcn-cli-tabs';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../registry/bases/base-ui/ui/tabs';
import { DEFAULT_NATIVE_ENGINE } from '../../constants/native-engines';
import { DEFAULT_PLATFORM_STYLE } from '../../constants/platform-styles';
import { useCurrentStyle } from '../../hooks/use-current-style';
import { usePlatformChoice } from '../../hooks/use-platform-choice';
import { nativeInstallItems } from '../../lib/native-install';
import type { NativeEngine } from '../../types/native-engine';
import type { PlatformStyle } from '../../types/platform';

interface NativeAddCommandProps {
  /** The registry item's name. */
  name: string;
  /** The engine whose registry it installs from; the engine the page's engine tabs select when omitted. */
  engine?: NativeEngine;
  /** The origin the registry is served from, which the MDX components bind. */
  origin: string;
  /** The tabs' classes, such as their place in the page. */
  className?: string;
}

/**
 * The command that adds a React Native item: by its `@zui` name, or by its URL in `engine`, else the engine the page's
 * engine tabs select, and the style the page shows, for an app without the `@zui` entry. Both forms stay in the HTML.
 */
function NativeAddCommand(props: NativeAddCommandProps): ReactNode {
  return (
    // Until the search params are read on the client, a statically rendered page shows the defaults.
    <Suspense
      fallback={
        <NativeAddCommandTabs
          {...props}
          engine={props.engine ?? DEFAULT_NATIVE_ENGINE}
          style={DEFAULT_PLATFORM_STYLE.web}
        />
      }
    >
      <NativeAddCommandFromUrl {...props} />
    </Suspense>
  );
}

function NativeAddCommandFromUrl(props: NativeAddCommandProps): ReactNode {
  const { engine } = usePlatformChoice();
  return <NativeAddCommandTabs {...props} engine={props.engine ?? engine} style={useCurrentStyle('web')} />;
}

interface NativeAddCommandTabsProps extends Omit<NativeAddCommandProps, 'engine'> {
  engine: NativeEngine;
  style: PlatformStyle<'web'>;
}

function NativeAddCommandTabs({ name, engine, origin, style, className }: NativeAddCommandTabsProps): ReactNode {
  const items = nativeInstallItems(name, { engine, style, origin });
  return (
    <Tabs data-slot="native-add-command" defaultValue="registry" className={className}>
      <NativeAddCommandList aria-label="Item address">
        <NativeAddCommandTrigger value="registry">@zui</NativeAddCommandTrigger>
        <NativeAddCommandTrigger value="url">URL</NativeAddCommandTrigger>
      </NativeAddCommandList>
      <NativeAddCommandContent value="registry">
        <ShadcnCliTabs command="add" packages={[items.registry]} className="mt-6" />
      </NativeAddCommandContent>
      <NativeAddCommandContent value="url">
        <ShadcnCliTabs command="add" packages={[items.url]} className="mt-6" />
      </NativeAddCommandContent>
    </Tabs>
  );
}

function NativeAddCommandList(props: Omit<ComponentProps<typeof TabsList>, 'variant'>): ReactNode {
  return <TabsList data-slot="native-add-command-list" variant="line" {...props} />;
}

function NativeAddCommandTrigger(props: ComponentProps<typeof TabsTrigger>): ReactNode {
  return <TabsTrigger data-slot="native-add-command-trigger" {...props} />;
}

function NativeAddCommandContent(props: Omit<ComponentProps<typeof TabsContent>, 'keepMounted'>): ReactNode {
  return <TabsContent data-slot="native-add-command-content" {...props} keepMounted />;
}

export { NativeAddCommand };
