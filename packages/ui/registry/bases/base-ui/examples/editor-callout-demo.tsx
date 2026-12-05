'use client';

import { useState, type ReactNode } from 'react';

import type { IEditor, DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';

import { callout } from '@/registry/bases/base-ui/editor/document/features/callout';
import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import { DocumentEditor } from '@/registry/bases/base-ui/editor/document/react';
import { BubbleMenu } from '@/registry/bases/base-ui/editor/document/ui/bubble-menu';
import { EditorToolbar } from '@/registry/bases/base-ui/editor/document/ui/editor-toolbar';
import { SlashMenu } from '@/registry/bases/base-ui/editor/document/ui/slash-menu';

const features = [standardKit(), callout()];
const contributions = collectUiContributions(features);

function editorCalloutDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function editorCalloutDemoNode(variant: string, text: string): NodeJSON {
  return { type: 'callout', attrs: { variant }, content: [editorCalloutDemoParagraph(text)] };
}

const content: DocJSON = {
  type: 'doc',
  content: [
    editorCalloutDemoParagraph('Type / and pick Callout to add another.'),
    editorCalloutDemoNode('warning', 'Carry cash: many stalls in the old town take no cards.'),
    editorCalloutDemoNode('success', 'The night market opens at six and runs until late.'),
  ],
};

/** A document with a warning callout and a success callout. */
function EditorCalloutDemo(): ReactNode {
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

export { EditorCalloutDemo };
