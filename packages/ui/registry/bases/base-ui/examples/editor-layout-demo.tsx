'use client';

import type { ReactNode } from 'react';
import { z } from 'zod';

import {
  defineFeature,
  type DocJSON,
  type EditorFeature,
  type NodeViewProps,
} from '@zeroxsolutions/editor-core/document/core/index';

import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import { BlockLayoutFrame } from '@/registry/bases/base-ui/editor/document/blocks/block-layout-frame';
import { DEFAULT_LAYOUT_WORDS } from '@/registry/bases/base-ui/editor/document/layout';
import { Editor } from '@/registry/bases/base-ui/editor/document/react';
import { Card, CardContent } from '@/registry/bases/base-ui/ui/card';

const panelAttrs = z.object({
  align: z.enum(['start', 'center', 'end']).nullable().default(null),
  width: z
    .union([z.number(), z.literal('full')])
    .nullable()
    .default(null),
});

/** A block drawn as a media block's view draws it: a card inside the frame that carries its layout. */
function EditorLayoutDemoPanel({
  attrs,
  editor,
  getPos,
  editable,
}: NodeViewProps<z.infer<typeof panelAttrs>>): ReactNode {
  return (
    <BlockLayoutFrame
      align={attrs.align}
      width={attrs.width}
      resizable
      fit={false}
      place={editable ? { editor, getPos } : null}
      words={DEFAULT_LAYOUT_WORDS}
    >
      <Card>
        <CardContent>A block that takes a layout</CardContent>
      </Card>
    </BlockLayoutFrame>
  );
}

const panel: EditorFeature = defineFeature({
  id: 'panel',
  nodes: [
    {
      name: 'panel',
      group: 'block',
      atom: true,
      selectable: true,
      draggable: true,
      attrs: panelAttrs,
      render: EditorLayoutDemoPanel,
    },
  ],
});

const features = [
  standardKit({
    layout: {
      types: { panel: ['align', 'width', 'spaceBefore', 'spaceAfter'] },
    },
  }),
  panel,
];

const content: DocJSON = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Select the block below, then align it, drag its sides or press its arrow keys.',
        },
      ],
    },
    { type: 'panel', attrs: { align: 'center', width: 0.6 } },
  ],
};

/** The layout kit on a block of the Document Editor: its toolbar, its alignment, its full width and its handles. */
function EditorLayoutDemo(): ReactNode {
  return (
    <div className="w-full max-w-2xl">
      <Editor features={features} content={content} />
    </div>
  );
}

export { EditorLayoutDemo };
