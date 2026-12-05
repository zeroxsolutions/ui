'use client';

import { useState, type ReactNode } from 'react';

import type { IEditor, DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';

import { tableOfContents } from '@/registry/bases/base-ui/editor/document/features/table-of-contents';
import { standardKit } from '@/registry/bases/base-ui/editor/document/features/standard';
import { DocumentEditor } from '@/registry/bases/base-ui/editor/document/react';
import { BubbleMenu } from '@/registry/bases/base-ui/editor/document/ui/bubble-menu';
import { EditorToolbar } from '@/registry/bases/base-ui/editor/document/ui/editor-toolbar';
import { SlashMenu } from '@/registry/bases/base-ui/editor/document/ui/slash-menu';

const features = [standardKit(), tableOfContents()];
const contributions = collectUiContributions(features);

function editorTableOfContentsDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

const content: DocJSON = {
  type: 'doc',
  content: [
    editorTableOfContentsDemoParagraph('Rename a heading and the list follows.'),
    { type: 'tableOfContents' },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Install' }] },
    editorTableOfContentsDemoParagraph('Add the editor and the features you want.'),
    { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Styles' }] },
    editorTableOfContentsDemoParagraph('Copy the styles into your global CSS.'),
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Use' }] },
    editorTableOfContentsDemoParagraph('Each entry scrolls to its heading.'),
  ],
};

/** A document with a table of contents above its headings. */
function EditorTableOfContentsDemo(): ReactNode {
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

export { EditorTableOfContentsDemo };
