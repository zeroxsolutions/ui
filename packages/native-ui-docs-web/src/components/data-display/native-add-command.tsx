'use client';

import { Suspense, type ReactNode } from 'react';

import { ShadcnCliTabs } from '@zeroxsolutions/ui/registry/bases/base-ui/components/data-display/shadcn-cli-tabs';
import { DEFAULT_PLATFORM_STYLE } from '@zeroxsolutions/ui/site/constants/platform-styles';
import { useCurrentStyle } from '@zeroxsolutions/ui/site/hooks/use-current-style';
import { useRememberedEngine } from '@zeroxsolutions/ui/site/hooks/use-remembered-choice';
import { nativeInstallItems } from '../../lib/native-install';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@zeroxsolutions/ui/registry/bases/base-ui/ui/tabs';
import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';
import type { PlatformStyle } from '@zeroxsolutions/ui/site/types/platform';

interface NativeAddCommandProps {
  /** The registry item's name. */
  name: string;
  /** The engine the page is read under, which a native component page binds; absent, the engine the reader last read. */
  engine?: NativeEngine;
  /** The origin the registry is served from, which the MDX components bind. */
  origin: string;
  /** The tabs' classes, such as their place in the page. */
  className?: string;
}

/**
 * The command that adds a native item: by its `@zui` name, or by its URL in the engine and the style the
 * page shows, for an app without the `@zui` entry.
 */
function NativeAddCommand({ engine, ...props }: NativeAddCommandProps): ReactNode {
  const remembered = useRememberedEngine();
  const read = engine ?? remembered;
  return (
    // Until the search params are read on the client, a statically rendered page shows the default style.
    <Suspense fallback={<NativeAddCommandTabs {...props} engine={read} style={DEFAULT_PLATFORM_STYLE.native} />}>
      <NativeAddCommandFromUrl {...props} engine={read} />
    </Suspense>
  );
}

interface NativeAddCommandFromUrlProps extends NativeAddCommandProps {
  engine: NativeEngine;
}

function NativeAddCommandFromUrl(props: NativeAddCommandFromUrlProps): ReactNode {
  return <NativeAddCommandTabs {...props} style={useCurrentStyle('native')} />;
}

interface NativeAddCommandTabsProps extends NativeAddCommandFromUrlProps {
  style: PlatformStyle<'native'>;
}

function NativeAddCommandTabs({ name, engine, origin, style, className }: NativeAddCommandTabsProps): ReactNode {
  const items = nativeInstallItems(name, { engine, style, origin });
  return (
    <Tabs data-slot="native-add-command" defaultValue="registry" className={className}>
      <TabsList variant="line" aria-label="Item address">
        <TabsTrigger value="registry">@zui</TabsTrigger>
        <TabsTrigger value="url">URL</TabsTrigger>
      </TabsList>
      <TabsContent value="registry">
        <ShadcnCliTabs command="add" packages={[items.registry]} className="mt-6" />
      </TabsContent>
      <TabsContent value="url">
        <ShadcnCliTabs command="add" packages={[items.url]} className="mt-6" />
      </TabsContent>
    </Tabs>
  );
}

export { NativeAddCommand };
