'use client';

import { useState, type ReactNode } from 'react';

import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';

import { card as cardBlock } from '@zeroxsolutions/editor-core/blocks/index';
import { card } from '@/registry/bases/base-ui/editor/document/features/card';
import { columns } from '@/registry/bases/base-ui/editor/document/features/columns';
import { image } from '@/registry/bases/base-ui/editor/document/features/image';
import { section } from '@/registry/bases/base-ui/editor/document/features/section';
import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import { table } from '@/registry/bases/base-ui/editor/document/features/table';
import { DocumentEditor } from '@/registry/bases/base-ui/editor/document/react';
import { BubbleMenu } from '@/registry/bases/base-ui/editor/document/ui/bubble-menu';
import { EditorToolbar } from '@/registry/bases/base-ui/editor/document/ui/editor-toolbar';
import { SlashMenu } from '@/registry/bases/base-ui/editor/document/ui/slash-menu';
import { editorLayoutDocumentDemoContent } from '@/registry/bases/base-ui/examples/editor-layout-document-demo.content';

const features = [standardKit(), image(), columns(), table(), card(cardBlock), section()];
const contributions = collectUiContributions(features);

/** A page laid out in the Document Editor: a resized image, weighed columns, a sized table and a wide section. */
function EditorLayoutDocumentDemo(): ReactNode {
  const [editor, setEditor] = useState<IEditor | null>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setRoot} className="flex w-full max-w-2xl flex-col gap-3">
      {editor && <EditorToolbar editor={editor} items={contributions.toolbar} className="self-start" />}
      <DocumentEditor features={features} content={editorLayoutDocumentDemoContent} onReady={setEditor} />
      {editor && <SlashMenu editor={editor} items={contributions.slash} />}
      {editor && <BubbleMenu editor={editor} items={contributions.bubble} container={root} />}
    </div>
  );
}

export { EditorLayoutDocumentDemo };
