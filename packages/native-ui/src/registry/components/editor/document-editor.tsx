import { useRef, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import type { DOMProps } from 'expo/dom';
import type { Delta, DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { JSONValue } from '@/components/editor/web/editor/native/protocol';
import {
  useEditorBridge,
  type ContentConfig,
  type EditorBridge,
  type EditorContentBridgeProps,
  type StandardFeatureName,
} from '../../lib/editor-bridge';
import { createFamilyContext } from '../../lib/family-context';
import EditorContent from './editor-content';

/**
 * The WebView's own settings: iOS otherwise draws its form bar between the keyboard and the toolbar, and insets
 * the content under the screen's bars itself; the content grows with its document.
 */
const CONTENT_DOM = {
  hideKeyboardAccessoryView: true,
  contentInsetAdjustmentBehavior: 'never',
  matchContents: true,
} as const satisfies DOMProps;

/** What `onReady` hands the host. */
interface DocumentEditorHandle {
  /** Runs an editor-core command, such as `run('toggleMark', { name: 'bold' })`; dropped before the content is ready. */
  run(name: string, args?: JSONValue): void;
  /** Whether the `CHROME_COMMANDS` entry `key`, such as `toggleMark:bold`, can run at the caret. */
  can(key: string): boolean;
  /** The document as the content last reported it; null before its first snapshot. */
  getJSON(): DocJSON | null;
}

/** What the root hands the parts drawn inside it. */
interface DocumentEditorState {
  bridge: EditorBridge;
  contentProps: EditorContentBridgeProps;
  config: ContentConfig;
}

const [DocumentEditorProvider, useDocumentEditor] = createFamilyContext<DocumentEditorState>('DocumentEditor');

interface DocumentEditorProps extends Omit<ViewProps, 'children'> {
  /** The standard features the document holds, by name, before the app's own from `content-features.ts`. Read once. */
  features?: StandardFeatureName[];
  /** The document the editor opens with, read once. */
  content?: DocJSON;
  /** Whether typing changes the document. Default: true. Read once. */
  editable?: boolean;
  /** Called once, as the content is first ready. */
  onReady?(editor: DocumentEditorHandle): void;
  /** Called with each step-sized delta as the document changes, at most once a frame for each delta. */
  onChange?(delta: Delta): void;
  /** The block menu's accessible name, in the host's words. Default: `Block actions`. */
  blockMenuLabel?: string;
  /** The accessible name of the grip beside a block. Default: `Block handle`. */
  gripLabel?: string;
  /** The parts a host places, `DocumentEditorContent` among them. Given none, the editor draws its content. */
  children?: ReactNode;
}

/**
 * The Document Editor: the web editor drawn in a DOM component, whose bridge the root holds for its parts. As on
 * the web, `content` is read once and the host follows the document through `onChange` and `getJSON`.
 */
function DocumentEditor({
  features,
  content,
  editable,
  onReady,
  onChange,
  blockMenuLabel,
  gripLabel,
  children,
  ...props
}: DocumentEditorProps): ReactNode {
  const bridge = useEditorBridge({ initial: content });
  const callbacks = useRef({ onReady, onChange });
  callbacks.current = { onReady, onChange };
  const last = useRef<ContentSnapshot | null>(null);
  const readied = useRef(false);
  const config = useRef<ContentConfig>({ features, editable, blockMenuLabel, gripLabel }).current;

  const contentProps: EditorContentBridgeProps = {
    ...bridge.contentProps,
    onSnapshot: (snapshot) => {
      last.current = snapshot;
      bridge.contentProps.onSnapshot(snapshot);
      for (const delta of snapshot.deltas) callbacks.current.onChange?.(delta);
    },
    onContentReady: () => {
      bridge.contentProps.onContentReady();
      if (readied.current) return;
      readied.current = true;
      callbacks.current.onReady?.({
        run: bridge.run,
        can: (key) => last.current?.can[key] ?? false,
        getJSON: () => last.current?.doc ?? null,
      });
    },
  };

  return (
    <View {...props}>
      <DocumentEditorProvider value={{ bridge, contentProps, config }}>
        {children ?? <DocumentEditorContent />}
      </DocumentEditorProvider>
    </View>
  );
}

/** The document itself, the web editor's content drawn in a WebView. */
function DocumentEditorContent(): ReactNode {
  const { bridge, contentProps, config } = useDocumentEditor('DocumentEditorContent');
  return <EditorContent kind="document" ref={bridge.contentRef} {...contentProps} config={config} dom={CONTENT_DOM} />;
}

export { DocumentEditor, DocumentEditorContent };
export type { DocumentEditorHandle, DocumentEditorProps };
