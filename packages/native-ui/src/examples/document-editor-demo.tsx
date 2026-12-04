import { useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import type { NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

import { DocumentEditor, type DocumentEditorHandle } from '@/components/editor/document-editor';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

/** The text of `node`: a block's children apart, a paragraph's runs of text together. */
function textOf(node: NodeJSON): string {
  if (node.text !== undefined) return node.text;
  const children = node.content ?? [];
  return children.map(textOf).join(children.every((child) => child.text !== undefined) ? '' : ' ');
}

/**
 * A Document Editor whose host counts the words on each change, and shows the document it saves. It offers the
 * library's presets whose blocks its features hold: two columns, an FAQ, and a callout with a button.
 */
function DocumentEditorDemo(): ReactNode {
  const editor = useRef<DocumentEditorHandle | null>(null);
  const [words, setWords] = useState(0);
  const [saved, setSaved] = useState('');

  const count = (): void => {
    const doc = editor.current?.getJSON();
    setWords(doc ? textOf(doc).split(/\s+/).filter(Boolean).length : 0);
  };

  return (
    <View className="gap-4">
      <DocumentEditor
        features={['standard', 'columns', 'toggleHeading', 'callout', 'button', 'presets']}
        onReady={(ready) => {
          editor.current = ready;
        }}
        onChange={count}
      />
      <Text>{words === 1 ? '1 word' : `${words} words`}</Text>
      <Button onPress={() => setSaved(JSON.stringify(editor.current?.getJSON() ?? null))}>
        <Text>Save</Text>
      </Button>
      <View role="region" aria-label="Saved document">
        <Text>{saved}</Text>
      </View>
    </View>
  );
}

export { DocumentEditorDemo };
