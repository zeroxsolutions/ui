'use client';

import { Suspense, type ReactNode } from 'react';

import { InstallCommand } from '@zeroxsolutions/ui/registry/bases/base-ui/components/data-display/install-command';
import { DEFAULT_PLATFORM_STYLE } from '@zeroxsolutions/ui/site/constants/platform-styles';
import { useCurrentStyle } from '@zeroxsolutions/ui/site/hooks/use-current-style';
import { useRememberedEngine } from '@zeroxsolutions/ui/site/hooks/use-remembered-choice';
import { nativeInstallItems } from '../../lib/native-install';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@zeroxsolutions/ui/registry/bases/base-ui/ui/tabs';
import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';
import type { PlatformStyle } from '@zeroxsolutions/ui/site/types/platform';

interface NativeInstallCommandProps {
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
function NativeInstallCommand({ engine, ...props }: NativeInstallCommandProps): ReactNode {
  const remembered = useRememberedEngine();
  const read = engine ?? remembered;
  return (
    // Until the search params are read on the client, a statically rendered page shows the default style.
    <Suspense fallback={<NativeInstallCommandTabs {...props} engine={read} style={DEFAULT_PLATFORM_STYLE.native} />}>
      <NativeInstallCommandFromUrl {...props} engine={read} />
    </Suspense>
  );
}

interface NativeInstallCommandFromUrlProps extends NativeInstallCommandProps {
  engine: NativeEngine;
}

function NativeInstallCommandFromUrl(props: NativeInstallCommandFromUrlProps): ReactNode {
  return <NativeInstallCommandTabs {...props} style={useCurrentStyle('native')} />;
}

interface NativeInstallCommandTabsProps extends NativeInstallCommandFromUrlProps {
  style: PlatformStyle<'native'>;
}

function NativeInstallCommandTabs({
  name,
  engine,
  origin,
  style,
  className,
}: NativeInstallCommandTabsProps): ReactNode {
  const items = nativeInstallItems(name, { engine, style, origin });
  return (
    <Tabs data-slot="native-install-command" defaultValue="registry" className={className}>
      <TabsList variant="line" aria-label="Item address">
        <TabsTrigger value="registry">@zui</TabsTrigger>
        <TabsTrigger value="url">URL</TabsTrigger>
      </TabsList>
      <TabsContent value="registry">
        <InstallCommand command="add" packages={[items.registry]} className="mt-6" />
      </TabsContent>
      <TabsContent value="url">
        <InstallCommand command="add" packages={[items.url]} className="mt-6" />
      </TabsContent>
    </Tabs>
  );
}

export { NativeInstallCommand };
