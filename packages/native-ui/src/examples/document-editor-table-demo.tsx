import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

import { DocumentEditor } from '@/components/editor/document-editor';
import { Text } from '@/components/ui/text';

/** A cell of `type` holding `text`. */
function cell(type: 'tableHeader' | 'tableCell', text: string): NodeJSON {
  return { type, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

/** A line, then a table with a header row and a body row. */
const TABLE_DOCUMENT: DocJSON = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Before' }] },
    {
      type: 'table',
      content: [
        { type: 'tableRow', content: [cell('tableHeader', 'H1'), cell('tableHeader', 'H2')] },
        { type: 'tableRow', content: [cell('tableCell', 'C1'), cell('tableCell', 'C2')] },
      ],
    },
  ],
};

/**
 * A Document Editor opened on a table, whose block toolbar the content draws with its tooltips, under a caption the
 * host draws outside the content.
 */
function DocumentEditorTableDemo(): ReactNode {
  return (
    <View className="gap-4">
      <Text>Quarterly figures</Text>
      <DocumentEditor features={['standard', 'table']} content={TABLE_DOCUMENT} />
    </View>
  );
}

export { DocumentEditorTableDemo };
