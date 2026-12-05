'use client';

import type { ComponentProps, ReactNode } from 'react';

import { ShadcnCliTabs } from '../../../../registry/bases/base-ui/components/data-display/shadcn-cli-tabs';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../registry/bases/base-ui/ui/tabs';
import { rememberInstallForm, useRememberedInstallForm } from '../../hooks/use-remembered-choice';
import { NATIVE_INSTALL_FORMS } from '../../constants/native-install-forms';
import { usePlatformChoice } from '../../hooks/use-platform-choice';
import { nativeInstallItems } from '../../lib/native-install';
import { PlatformChoiceFromUrl } from '../navigation/platform-choice-from-url';
import type { NativeEngine } from '../../types/native-engine';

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
 * The form is the reader's one choice for every install block on every page, remembered like the engine.
 */
function NativeAddCommand({ name, engine, origin, className }: NativeAddCommandProps): ReactNode {
  const choice = usePlatformChoice();
  const form = useRememberedInstallForm();
  const items = nativeInstallItems(name, { engine: engine ?? choice.engine, style: choice.style, origin });
  return (
    <>
      <PlatformChoiceFromUrl />
      <Tabs
        data-slot="native-add-command"
        value={form}
        onValueChange={(next: string) => {
          const chosen = NATIVE_INSTALL_FORMS.find((candidate) => candidate === next);
          if (chosen) rememberInstallForm(chosen);
        }}
        className={className}
      >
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
    </>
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
