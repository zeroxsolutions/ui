'use client';

import { useState, type ReactNode } from 'react';

import type { IEditor, DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';

import { table } from '@/registry/bases/base-ui/editor/document/features/table';
import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import { DocumentEditor } from '@/registry/bases/base-ui/editor/document/react';
import { BubbleMenu } from '@/registry/bases/base-ui/editor/document/ui/bubble-menu';
import { EditorToolbar } from '@/registry/bases/base-ui/editor/document/ui/editor-toolbar';
import { SlashMenu } from '@/registry/bases/base-ui/editor/document/ui/slash-menu';

const features = [standardKit(), table()];
const contributions = collectUiContributions(features);

function editorTableDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function editorTableDemoRow(type: 'tableHeader' | 'tableCell', cells: string[]): NodeJSON {
  return { type: 'tableRow', content: cells.map((text) => ({ type, content: [editorTableDemoParagraph(text)] })) };
}

const content: DocJSON = {
  type: 'doc',
  content: [
    {
      type: 'table',
      content: [
        editorTableDemoRow('tableHeader', ['Stop', 'Days', 'Stay']),
        editorTableDemoRow('tableCell', ['Hue', '2', 'Riverside hotel']),
        editorTableDemoRow('tableCell', ['Hoi An', '3', 'Homestay']),
      ],
    },
  ],
};

/** A document with a three-column table. */
function EditorTableDemo(): ReactNode {
  const [editor, setEditor] = useState<IEditor | null>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setRoot} className="flex w-full max-w-2xl flex-col gap-3">
      {editor && <EditorToolbar editor={editor} items={contributions.toolbar} className="self-start" />}
      <DocumentEditor features={features} content={content} onReady={setEditor} />
      {editor && <SlashMenu editor={editor} items={contributions.slash} />}
      {editor && <BubbleMenu editor={editor} items={contributions.bubble} container={root} />}
    </div>
  );
}

export { EditorTableDemo };
