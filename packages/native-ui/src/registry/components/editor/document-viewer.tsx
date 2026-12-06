import type { ReactNode } from 'react';
import type { DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import type { DOMProps } from 'expo/dom';
import { useColorScheme } from '../../lib/color-scheme';
import { useEditorBridge, type StandardFeatureName } from '../../lib/editor-bridge';
import { openLink } from '../../lib/open-link';
import EditorContent from './editor-content';

/** The WebView's own settings: the content is as wide as the view and as tall as its document. */
const VIEWER_DOM = { matchContents: true, style: { width: '100%' } } as const satisfies DOMProps;

interface DocumentViewerProps {
  /** The document to show, as `getJSON` of a `DocumentEditor` answers it. */
  doc: DocJSON;
  /** The standard features whose blocks the document holds, by name, the same the editor was given. Read once. */
  features?: readonly StandardFeatureName[];
  /** The scheme the document draws in, whatever the app's. Default: the app's. */
  forcedMode?: 'light' | 'dark';
}

/**
 * A stored document drawn read only, as the web `DocumentViewer` draws it, in a WebView as tall as the document. A
 * link in it opens through `Linking` when it is an http, https, mailto or tel address, and never navigates the
 * WebView. Of the web's props it takes `doc`, `features` and `forcedMode`: `theme` holds functions, which do not cross
 * the WebView, and the rest are a div's.
 */
function DocumentViewer({ doc, features, forcedMode }: DocumentViewerProps): ReactNode {
  const bridge = useEditorBridge({ value: doc });
  const scheme = useColorScheme();
  return (
    <EditorContent
      kind="viewer"
      {...bridge.contentProps}
      theme={forcedMode ?? scheme}
      config={{ features: features === undefined ? undefined : [...features] }}
      onOpenLink={openLink}
      dom={VIEWER_DOM}
    />
  );
}

export { DocumentViewer };
export type { DocumentViewerProps };
