'use client';

import { useState, type ReactNode } from 'react';

import type { IEditor, DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';

import { codeBlock } from '@/registry/bases/base-ui/editor/document/features/code-block';
import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import { DocumentEditor } from '@/registry/bases/base-ui/editor/document/react';
import { BubbleMenu } from '@/registry/bases/base-ui/editor/document/ui/bubble-menu';
import { EditorToolbar } from '@/registry/bases/base-ui/editor/document/ui/editor-toolbar';
import { SlashMenu } from '@/registry/bases/base-ui/editor/document/ui/slash-menu';

const features = [standardKit(), codeBlock()];
const contributions = collectUiContributions(features);

function editorCodeBlockDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

const content: DocJSON = {
  type: 'doc',
  content: [
    editorCodeBlockDemoParagraph('Pick a language in the block header, then edit the code.'),
    {
      type: 'codeBlock',
      attrs: {
        language: 'typescript',
        code: "const stops = ['Hue', 'Da Nang', 'Hoi An'];\nconsole.log(stops.join(' -> '));",
      },
    },
  ],
};

/** A document with a TypeScript code block. */
function EditorCodeBlockDemo(): ReactNode {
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

export { EditorCodeBlockDemo };
