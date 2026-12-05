import type { ComponentProps, ReactNode } from 'react';

import { mdxComponents as siteMdxComponents } from '@zeroxsolutions/ui/site/components/data-display/mdx-components';
import {
  SourceCodeCardActions,
  SourceCodeCardCode,
  SourceCodeCardContent,
  SourceCodeCardCopy,
  SourceCodeCardFile,
  SourceCodeCardHeader,
  SourceCodeCardLanguage,
  SourceCodeCardLineNumbers,
  SourceCodeCardTitle,
  SourceCodeCardTrigger,
} from '@zeroxsolutions/ui/site/components/data-display/source-code-card';

import { ComponentsJson } from '@zeroxsolutions/ui/site/components/data-display/components-json';
import { NativeAddCommand } from '@zeroxsolutions/ui/site/components/data-display/native-add-command';
import { NativeDemoSource } from '@zeroxsolutions/ui/site/components/data-display/native-demo-source';
import { EngineTabs, EngineTabsContent } from '@zeroxsolutions/ui/site/components/navigation/engine-tabs';
import { PlatformTabs, PlatformTabsContent } from '@zeroxsolutions/ui/site/components/navigation/platform-tabs';
import { NATIVE_ENGINES } from '@zeroxsolutions/ui/site/constants/native-engines';
import { ComponentSource } from '@zeroxsolutions/ui/site/components/data-display/component-source';
import { ExamplePreview } from '@zeroxsolutions/ui/site/components/data-display/example-preview';
import { exampleDemos } from '@zeroxsolutions/ui/site/lib/example-demos';
import { editorExampleViewRoute } from '@zeroxsolutions/editor-docs-web/routes';

import { registryHomepage } from '@/lib/registry';

/** The demos this app serves a page of their own for; a preview of anything else gets no full page button. */
const demos = new Set(exampleDemos({ editor: true }));

/** A demo over its source, and a button to its own page where this app serves one. */
function MdxComponentsPreview(props: ComponentProps<typeof ExamplePreview>): ReactNode {
  return (
    <ExamplePreview
      data-slot="mdx-components-preview"
      viewHref={demos.has(props.name) ? editorExampleViewRoute.build({ name: props.name }) : undefined}
      className="mt-4 mb-12"
      {...props}
    />
  );
}

/** A file an item ships, in a block that folds, under the name `title` gives it in place of the file's own. */
function MdxComponentsSource({ file, title, ...props }: ComponentProps<typeof ComponentSource>): ReactNode {
  return (
    <ComponentSource data-slot="mdx-components-source" file={file} className="mt-6" {...props}>
      <SourceCodeCardHeader>
        <SourceCodeCardTitle>
          <SourceCodeCardLanguage>{props.language}</SourceCodeCardLanguage>
          {title || file ? <SourceCodeCardFile>{title ?? file?.split('/').pop()}</SourceCodeCardFile> : null}
        </SourceCodeCardTitle>
        <SourceCodeCardActions>
          <SourceCodeCardCopy />
          <SourceCodeCardTrigger />
        </SourceCodeCardActions>
      </SourceCodeCardHeader>
      <SourceCodeCardContent>
        <SourceCodeCardLineNumbers />
        <SourceCodeCardCode />
      </SourceCodeCardContent>
    </ComponentSource>
  );
}

/** What a page says per platform, React and React Native, as tabs that every set on the page moves together. */
function MdxComponentsPlatformTabs(props: ComponentProps<typeof PlatformTabs>): ReactNode {
  return <PlatformTabs className="mt-6" {...props} />;
}

/** What the React Native tab says per styling engine, as tabs that every set on the page moves together. */
function MdxComponentsEngineTabs(props: ComponentProps<typeof EngineTabs>): ReactNode {
  return <EngineTabs className="mt-6" {...props} />;
}

/** The commands that add a React Native item, under one tab per engine, from this app's registry. */
function MdxComponentsNativeAddCommand({ name }: { name: string }): ReactNode {
  return (
    <EngineTabs className="mt-6">
      {NATIVE_ENGINES.map((engine) => (
        <EngineTabsContent key={engine} engine={engine}>
          <NativeAddCommand name={name} engine={engine} origin={registryHomepage} />
        </EngineTabsContent>
      ))}
    </EngineTabs>
  );
}

/** A React Native app's `components.json` for one engine, naming this app's registry. */
function MdxComponentsComponentsJson(props: Omit<ComponentProps<typeof ComponentsJson>, 'origin'>): ReactNode {
  return <ComponentsJson origin={registryHomepage} className="mt-6" {...props} />;
}

/** A React Native demo's source, as a code card. */
function MdxComponentsNativeDemoSource(props: ComponentProps<typeof NativeDemoSource>): ReactNode {
  return <NativeDemoSource className="mt-6" {...props} />;
}

/**
 * Every element and component a page in `content/docs/editor` may use, passed to its compiled body: the
 * site's own, and the demo previews and source cards that read the examples index.
 */
const mdxComponents = {
  ...siteMdxComponents,
  ExamplePreview: MdxComponentsPreview,
  ComponentSource: MdxComponentsSource,
  PlatformTabs: MdxComponentsPlatformTabs,
  PlatformTab: PlatformTabsContent,
  EngineTabs: MdxComponentsEngineTabs,
  EngineTab: EngineTabsContent,
  NativeAddCommand: MdxComponentsNativeAddCommand,
  ComponentsJson: MdxComponentsComponentsJson,
  NativeDemoSource: MdxComponentsNativeDemoSource,
};

export { mdxComponents };
