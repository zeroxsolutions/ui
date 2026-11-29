'use client';

import type { ReactNode } from 'react';

import type { DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import {
  DocumentEditor,
  DocumentEditorBlockMenu,
  DocumentEditorBubbleMenu,
  DocumentEditorContent,
  DocumentEditorSlashMenu,
  DocumentEditorToolbar,
} from '@/registry/bases/base-ui/editor/document/react';

const features = [standardKit()];

function documentEditorDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function documentEditorDemoTask(text: string, checked: boolean): NodeJSON {
  return { type: 'taskItem', attrs: { checked }, content: [documentEditorDemoParagraph(text)] };
}

const content: DocJSON = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Weekend in Hoi An' }] },
    documentEditorDemoParagraph('Select text to format it, or type / on an empty line to add a block.'),
    {
      type: 'bulletList',
      content: [
        { type: 'listItem', content: [documentEditorDemoParagraph('The old town by lantern light')] },
        { type: 'listItem', content: [documentEditorDemoParagraph('An Bang beach in the morning')] },
      ],
    },
    {
      type: 'taskList',
      content: [
        documentEditorDemoTask('Book the bus from Da Nang', true),
        documentEditorDemoTask('Pack a rain jacket', false),
      ],
    },
  ],
};

/** A short document with a heading, a paragraph, a list and a task list, under the toolbar. */
function DocumentEditorDemo(): ReactNode {
  return (
    <DocumentEditor features={features} content={content} className="flex w-full max-w-2xl flex-col gap-3">
      <DocumentEditorToolbar className="self-start" />
      <DocumentEditorContent />
      <DocumentEditorBlockMenu />
      <DocumentEditorSlashMenu />
      <DocumentEditorBubbleMenu />
    </DocumentEditor>
  );
}

export { DocumentEditorDemo };
