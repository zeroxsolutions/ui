'use client';

import type { ReactNode } from 'react';

import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import {
  DocumentEditor,
  DocumentEditorBlockMenu,
  DocumentEditorBubbleMenu,
  DocumentEditorContent,
  DocumentEditorSlashMenu,
  DocumentEditorToolbar,
} from '@/registry/bases/base-ui/editor/document/react';
import { documentEditorDemoContent } from '@/registry/bases/base-ui/examples/document-editor-demo.content';

const features = [standardKit()];

/** A short document with a heading, a paragraph, a list and a task list, under the toolbar. */
function DocumentEditorDemo(): ReactNode {
  return (
    <DocumentEditor
      features={features}
      content={documentEditorDemoContent}
      className="flex w-full max-w-2xl flex-col gap-3"
    >
      <DocumentEditorToolbar className="self-start" />
      <DocumentEditorContent />
      <DocumentEditorBlockMenu />
      <DocumentEditorSlashMenu />
      <DocumentEditorBubbleMenu />
    </DocumentEditor>
  );
}

export { DocumentEditorDemo };
