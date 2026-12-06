import { useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import type { DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

import { DocumentEditor, type DocumentEditorHandle } from '@/components/editor/document-editor';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

/** A cell of `type` holding `text`. */
function cell(type: 'tableHeader' | 'tableCell', text: string): NodeJSON {
  return { type, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

/**
 * A line, an image with no address yet at half its line's width, a table with a header row and a body row, then a
 * code block.
 */
const TABLE_DOCUMENT: DocJSON = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Before' }] },
    { type: 'image', attrs: { src: '', width: 0.5 } },
    {
      type: 'table',
      content: [
        { type: 'tableRow', content: [cell('tableHeader', 'H1'), cell('tableHeader', 'H2')] },
        { type: 'tableRow', content: [cell('tableCell', 'C1'), cell('tableCell', 'C2')] },
      ],
    },
    { type: 'codeBlock', attrs: { language: 'text', code: 'total = sum(rows)' } },
  ],
};

/**
 * A Document Editor opened on an image, a table and a code block, whose layout the author sets from the native layout
 * panel and the width handles in the content, under a caption and a Save the host draws outside the content, and
 * over the document it saves.
 */
function DocumentEditorTableDemo(): ReactNode {
  const editor = useRef<DocumentEditorHandle | null>(null);
  const [saved, setSaved] = useState('');
  return (
    <View className="gap-4">
      <Text>Quarterly figures</Text>
      {/* Above the editor: the toolbar docked over the keyboard while the content has the focus covers what is below. */}
      <Button onPress={() => setSaved(JSON.stringify(editor.current?.getJSON() ?? null))}>
        <Text>Save</Text>
      </Button>
      <DocumentEditor
        features={['standard', 'image', 'table', 'codeBlock']}
        content={TABLE_DOCUMENT}
        onReady={(ready) => {
          editor.current = ready;
        }}
      />
      <View role="region" aria-label="Saved document">
        <Text>{saved}</Text>
      </View>
    </View>
  );
}

export { DocumentEditorTableDemo };
