import type { DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

function editorLayoutDocumentDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

const SHARE = 'https://ui.zeroxsolutions.com/og/docs/editor';

const editorLayoutDocumentDemoCell = (type: 'tableHeader' | 'tableCell', text: string): NodeJSON => ({
  type,
  content: [editorLayoutDocumentDemoParagraph(text)],
});

/** An image, columns, a table and a section, each with the layout the demo sets. */
export const editorLayoutDocumentDemoContent: DocJSON = {
  type: 'doc',
  content: [
    editorLayoutDocumentDemoParagraph('Select the image to align it, drag its sides or make it full width.'),
    {
      type: 'image',
      attrs: {
        src: `${SHARE}/document-editor/image.png`,
        alt: 'The Document Editor share card',
        align: 'center',
        width: 0.5,
      },
    },
    editorLayoutDocumentDemoParagraph('Drag the line between the two columns, or add one from their toolbar.'),
    {
      type: 'columns',
      attrs: { ratio: [8, 4], valign: 'center' },
      content: [
        {
          type: 'column',
          content: [
            editorLayoutDocumentDemoParagraph('Two thirds of the line, held in the middle of the taller lane.'),
          ],
        },
        { type: 'column', content: [editorLayoutDocumentDemoParagraph('One third.')] },
      ],
    },
    {
      type: 'table',
      attrs: { columnWidths: [0.3, 0.7] },
      content: [
        {
          type: 'tableRow',
          content: [
            editorLayoutDocumentDemoCell('tableHeader', 'Block'),
            editorLayoutDocumentDemoCell('tableHeader', 'Its layout'),
          ],
        },
        {
          type: 'tableRow',
          content: [
            editorLayoutDocumentDemoCell('tableCell', 'Table'),
            editorLayoutDocumentDemoCell('tableCell', 'Column widths and full width'),
          ],
        },
      ],
    },
    {
      type: 'section',
      attrs: { background: 'muted', padding: 'large', width: 'wide' },
      content: [
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'A wide section' }] },
        {
          type: 'card',
          attrs: {
            image: `${SHARE}/email-editor/image.png`,
            alt: 'The Email Editor share card',
            heading: 'Email Editor',
            buttonLabel: 'Read the guide',
            buttonHref: 'https://ui.zeroxsolutions.com/docs/editor/email-editor',
            width: 0.7,
            align: 'center',
          },
          content: [{ type: 'text', text: 'A card at seven tenths of the section, in its middle.' }],
        },
      ],
    },
  ],
};
