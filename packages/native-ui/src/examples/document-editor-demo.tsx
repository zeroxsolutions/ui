import { useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import type { DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

import { DocumentEditor, type DocumentEditorHandle } from '@/components/editor/document-editor';
import { DocumentViewer } from '@/components/editor/document-viewer';
import type { NativeUpload } from '@/lib/native-uploads';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { documentEditorDemoContent } from '@/examples/document-editor-demo.content';

/** The text of `node`: a block's children apart, a paragraph's runs of text together. */
function textOf(node: NodeJSON): string {
  if (node.text !== undefined) return node.text;
  const children = node.content ?? [];
  return children.map(textOf).join(children.every((child) => child.text !== undefined) ? '' : ' ');
}

/** The features the demo's editor holds, which its viewer draws the blocks of. */
const DEMO_FEATURES = [
  'standard',
  'link',
  'columns',
  'toggleHeading',
  'callout',
  'button',
  'image',
  'file',
  'presets',
] as const;

/** The picture every file the demo uploads answers with, which the site already serves. */
const DEMO_PICTURE = 'https://ui.zeroxsolutions.com/og/docs/editor/document-editor/image.png';

/**
 * An upload that sends nothing: it fills the progress in ten steps over a second, then answers `DEMO_PICTURE`.
 * The file never leaves the device.
 */
const simulatedNativeUpload: NativeUpload = (_file, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      onProgress(step / 10);
      if (step < 10) return;
      clearInterval(timer);
      resolve({ url: DEMO_PICTURE });
    }, 100);
    signal.addEventListener(
      'abort',
      () => {
        clearInterval(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });

/**
 * A Document Editor opened on the web demo's document, whose host counts the words it opens with and on each change, and shows the document it saves as JSON and in a `DocumentViewer`. It offers the
 * library's presets whose blocks its features hold: two columns, an FAQ, and a callout with a button. Its images and
 * files upload from the device's camera, photos and files through a simulated upload.
 */
function DocumentEditorDemo(): ReactNode {
  const editor = useRef<DocumentEditorHandle | null>(null);
  const [words, setWords] = useState(0);
  const [saved, setSaved] = useState('');
  const [savedDoc, setSavedDoc] = useState<DocJSON | null>(null);

  const count = (): void => {
    const doc = editor.current?.getJSON();
    setWords(doc ? textOf(doc).split(/\s+/).filter(Boolean).length : 0);
  };

  return (
    <View className="gap-4">
      <DocumentEditor
        label="Trip notes"
        features={[...DEMO_FEATURES]}
        content={documentEditorDemoContent}
        upload={simulatedNativeUpload}
        onReady={(ready) => {
          editor.current = ready;
          // The document it opens with, before any change.
          count();
        }}
        onChange={count}
      />
      <Text>{words === 1 ? '1 word' : `${words} words`}</Text>
      <Button
        onPress={() => {
          const doc = editor.current?.getJSON() ?? null;
          setSaved(JSON.stringify(doc));
          setSavedDoc(doc);
        }}
      >
        <Text>Save</Text>
      </Button>
      <View role="region" aria-label="Saved document">
        <Text>{saved}</Text>
      </View>
      <View role="region" aria-label="Document viewer">
        {savedDoc !== null && <DocumentViewer doc={savedDoc} features={DEMO_FEATURES} />}
      </View>
    </View>
  );
}

export { DocumentEditorDemo };
