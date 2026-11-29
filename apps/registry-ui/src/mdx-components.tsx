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
import { registryHomepage } from '@/lib/registry';
import { writtenDocsPage } from '@/lib/source';

import { BlockPreview } from '@zeroxsolutions/ui-docs-web/components/data-display/block-preview';
import { ComponentsList } from '@zeroxsolutions/ui-docs-web/components/data-display/components-list';
import { ComponentSource } from '@zeroxsolutions/ui/site/components/data-display/component-source';
import { ExamplePreview } from '@zeroxsolutions/ui/site/components/data-display/example-preview';
import { exampleDemos } from '@zeroxsolutions/ui/site/lib/example-demos';
import { viewRoute } from '@zeroxsolutions/ui-docs-web/routes';
import { WebInitCommand } from '@zeroxsolutions/ui-docs-web/components/data-display/web-init-command';
import { WebComponentsJson } from '@zeroxsolutions/ui-docs-web/components/data-display/web-components-json';

/** The demos this app serves a page of their own for; a preview of anything else gets no full page button. */
const demos = new Set(exampleDemos({ editor: false }));

/** A demo over its source, and a button to its own page where this app serves one. */
function MdxComponentsPreview(props: ComponentProps<typeof ExamplePreview>): ReactNode {
  return (
    <ExamplePreview
      data-slot="mdx-components-preview"
      viewHref={demos.has(props.name) ? viewRoute.build({ name: props.name }) : undefined}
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

function MdxComponentsBlockPreview(props: ComponentProps<typeof BlockPreview>): ReactNode {
  return <BlockPreview data-slot="mdx-components-block-preview" className="mt-4 mb-12" {...props} />;
}

function MdxComponentsComponentsList(): ReactNode {
  return (
    <ComponentsList data-slot="mdx-components-components-list" className="mt-8" writtenDocsPage={writtenDocsPage} />
  );
}

function MdxComponentsInitCommand(): ReactNode {
  return <WebInitCommand data-slot="mdx-components-init-command" className="mt-6" />;
}

function MdxComponentsJson(): ReactNode {
  return <WebComponentsJson origin={registryHomepage} className="mt-6" />;
}

/**
 * Every element and component a page in `content/docs` may use, passed to its compiled body: the site's
 * own, and the components that read this app's registry and docs.
 */
const mdxComponents = {
  ...siteMdxComponents,
  ComponentPreview: MdxComponentsPreview,
  BlockPreview: MdxComponentsBlockPreview,
  ComponentSource: MdxComponentsSource,
  ComponentsList: MdxComponentsComponentsList,
  InitCommand: MdxComponentsInitCommand,
  WebComponentsJson: MdxComponentsJson,
};

export { mdxComponents };
