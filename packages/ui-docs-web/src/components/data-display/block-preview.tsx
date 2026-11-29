import type { ComponentProps, ReactNode } from 'react';

import { BlockFrame } from '@zeroxsolutions/ui/site/components/data-display/block-frame';
import { ComponentPreview } from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/component-preview';
import { Index } from '@zeroxsolutions/ui/registry/bases/base-ui/examples/__index__';

import { publishedBlocks } from '../../lib/published-items';
import { viewRoute } from '../../routes';
import { ExampleSource } from '@zeroxsolutions/ui/site/components/data-display/example-source';
import { EMBED_PARAM } from '@zeroxsolutions/ui/site/lib/view-params';

interface BlockPreviewProps extends Omit<ComponentProps<typeof ComponentPreview>, 'children'> {
  /** The demo whose source shows under the frame. */
  name: string;
  /** The published block the frame shows, on its own page embedded, so it lays out at the frame's width. */
  block: string;
  code?: string;
  language?: string;
  lines?: string;
}

/**
 * A docs page's `<BlockPreview name block>`: the block framed edge to edge above its demo's source.
 * @throws for a name or a block the registry lacks
 */
function BlockPreview({ name, block, code, language, lines, ...props }: BlockPreviewProps): ReactNode {
  if (!Index[name]) throw new Error(`BlockPreview: "${name}" is not in the examples index`);
  const item = publishedBlocks.find((entry) => entry.name === block);
  if (!item) throw new Error(`BlockPreview: "${block}" is not a published block`);
  return (
    <ComponentPreview data-slot="block-preview" {...props}>
      <BlockFrame src={`${viewRoute.build({ name: item.name })}?${EMBED_PARAM}=1`} title={item.title} />
      <ExampleSource name={name} code={code} language={language} lines={lines} />
    </ComponentPreview>
  );
}

export { BlockPreview };
