'use client';

import { useState, type ReactNode } from 'react';

import type { IEditor, DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';

import { toggle } from '@/registry/bases/base-ui/editor/document/features/toggle';
import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import { DocumentEditor } from '@/registry/bases/base-ui/editor/document/react';
import { BubbleMenu } from '@/registry/bases/base-ui/editor/document/ui/bubble-menu';
import { EditorToolbar } from '@/registry/bases/base-ui/editor/document/ui/editor-toolbar';
import { SlashMenu } from '@/registry/bases/base-ui/editor/document/ui/slash-menu';

const features = [standardKit(), toggle()];
const contributions = collectUiContributions(features);

function editorToggleDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function editorToggleDemoNode(open: boolean, text: string): NodeJSON {
  return { type: 'toggle', attrs: { open }, content: [editorToggleDemoParagraph(text)] };
}

const content: DocJSON = {
  type: 'doc',
  content: [
    editorToggleDemoNode(true, 'Visas: most visitors can apply online before they fly.'),
    editorToggleDemoNode(false, 'Money: the folded block stays folded until you open it.'),
  ],
};

/** A document with an open toggle and a closed one. */
function EditorToggleDemo(): ReactNode {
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

export { EditorToggleDemo };
