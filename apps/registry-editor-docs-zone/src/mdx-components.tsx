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

import { ComponentSource } from '@zeroxsolutions/ui/site/components/data-display/component-source';
import { ExamplePreview } from '@zeroxsolutions/ui/site/components/data-display/example-preview';
import { exampleDemos } from '@zeroxsolutions/ui/site/lib/example-demos';
import { editorExampleViewRoute } from '@zeroxsolutions/editor-docs-web/routes';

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

/**
 * Every element and component a page in `content/docs/editor` may use, passed to its compiled body: the
 * site's own, and the demo previews and source cards that read the examples index.
 */
const mdxComponents = {
  ...siteMdxComponents,
  ComponentPreview: MdxComponentsPreview,
  ComponentSource: MdxComponentsSource,
};

export { mdxComponents };
