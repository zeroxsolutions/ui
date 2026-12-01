import type { ComponentProps, ReactNode } from 'react';

import { DEFAULT_NATIVE_ENGINE } from '@zeroxsolutions/ui/site/constants/native-engines';
import { mdxComponents, MdxComponentsLink } from '@zeroxsolutions/ui/site/components/data-display/mdx-components';
import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';
import { ComponentsJson } from '@zeroxsolutions/native-ui-docs-web/components/data-display/components-json';
import { EngineTabs, EngineTabsItem } from '@zeroxsolutions/native-ui-docs-web/components/data-display/engine-tabs';
import { NativeAddCommand } from '@zeroxsolutions/native-ui-docs-web/components/data-display/native-add-command';
import { NativeComponentsList } from '@zeroxsolutions/native-ui-docs-web/components/data-display/native-components-list';
import { NativeDocsLink } from '@zeroxsolutions/native-ui-docs-web/components/data-display/native-docs-link';
import { NativePreview } from '@zeroxsolutions/native-ui-docs-web/components/data-display/native-preview';
import { withNativeEngine } from '@zeroxsolutions/native-ui-docs-web/lib/native-location';

import { registryHomepage } from '@/lib/registry';

/**
 * Every element and component a page in `content/native` may use. `engine` is the one a component page
 * is read under, and is absent on a native docs page: it moves the page's links to other component
 * pages onto it, and shows only its part of each `EngineTabs`.
 */
function nativeMdxComponents(engine?: NativeEngine) {
  function MdxComponentsNativeLink({ href, ...props }: ComponentProps<'a'>): ReactNode {
    if (!engine) return <NativeDocsLink href={href} {...props} />;
    return (
      <MdxComponentsLink
        data-slot="mdx-components-native-link"
        href={href ? withNativeEngine(href, engine) : href}
        {...props}
      />
    );
  }

  function MdxComponentsEngineTabs(props: Omit<ComponentProps<typeof EngineTabs>, 'engine'>): ReactNode {
    return <EngineTabs engine={engine} className={engine ? undefined : 'mt-6'} {...props} />;
  }

  function MdxComponentsAddCommand(
    props: Omit<ComponentProps<typeof NativeAddCommand>, 'engine' | 'origin'>,
  ): ReactNode {
    return <NativeAddCommand engine={engine} origin={registryHomepage} className="mt-6" {...props} />;
  }

  function MdxComponentsJson(props: Omit<ComponentProps<typeof ComponentsJson>, 'origin'>): ReactNode {
    return <ComponentsJson origin={registryHomepage} className="mt-6" {...props} />;
  }

  function MdxComponentsPreview(props: Omit<ComponentProps<typeof NativePreview>, 'engine'>): ReactNode {
    return <NativePreview engine={engine ?? DEFAULT_NATIVE_ENGINE} className="mt-4 mb-12" {...props} />;
  }

  function MdxComponentsComponentsList(): ReactNode {
    return <NativeComponentsList data-slot="mdx-components-components-list" engine={engine ?? DEFAULT_NATIVE_ENGINE} />;
  }

  return {
    ...mdxComponents,
    a: MdxComponentsNativeLink,
    EngineTabs: MdxComponentsEngineTabs,
    EngineTab: EngineTabsItem,
    AddCommand: MdxComponentsAddCommand,
    ComponentsJson: MdxComponentsJson,
    ComponentsList: MdxComponentsComponentsList,
    NativePreview: MdxComponentsPreview,
  };
}

export { nativeMdxComponents };
