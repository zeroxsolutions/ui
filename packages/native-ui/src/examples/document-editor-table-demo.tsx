import type { ReactNode } from 'react';
import type { DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

import { DocumentEditor } from '@/components/editor/document-editor';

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

/** A Document Editor opened on a table, whose block toolbar the content draws with its tooltips. */
function DocumentEditorTableDemo(): ReactNode {
  return <DocumentEditor features={['standard', 'table']} content={TABLE_DOCUMENT} />;
}

export { DocumentEditorTableDemo };
