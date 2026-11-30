import type { ComponentProps, ReactNode } from 'react';

import { DevicePreview, DevicePreviewStage } from '../../../../registry/bases/base-ui/components/layout/device-preview';
import { RegistryExample } from './registry-example';
import { Index } from '../../../../registry/bases/base-ui/examples/__index__';

import { ExamplePreviewStage } from './example-preview-stage';
import { ExampleSource } from './example-source';

interface ExamplePreviewProps extends Omit<ComponentProps<typeof DevicePreview>, 'children'> {
  /** A demo name in the examples index. */
  name: string;
  /**
   * The demo's source, its language and its lines, packed by `packHighlightLines`, which `rehypeDocsCode`
   * sets as the page compiles.
   */
  code?: string;
  language?: string;
  lines?: string;
  /**
   * The demo's page of its own, which a button on the stage opens in a new tab and the stage frames at another
   * device or theme; none, no button and no device or theme bar.
   */
  viewHref?: string;
}

/**
 * A docs page's `<ExamplePreview name>`: the demo live above its source.
 * @throws for a name the index lacks, so the page fails its build
 */
function ExamplePreview({ name, code, language, lines, viewHref, ...props }: ExamplePreviewProps): ReactNode {
  if (!Index[name]) throw new Error(`ExamplePreview: "${name}" is not in the examples index`);
  const demo = <RegistryExample name={name} />;
  return (
    <DevicePreview data-slot="example-preview" {...props}>
      {viewHref ? (
        <ExamplePreviewStage name={name} viewHref={viewHref}>
          {demo}
        </ExamplePreviewStage>
      ) : (
        <DevicePreviewStage>{demo}</DevicePreviewStage>
      )}
      <ExampleSource name={name} code={code} language={language} lines={lines} />
    </DevicePreview>
  );
}

export { ExamplePreview };
