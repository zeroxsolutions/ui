import type { DocJSON, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';

function documentEditorDemoParagraph(text: string): NodeJSON {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function documentEditorDemoTask(text: string, checked: boolean): NodeJSON {
  return { type: 'taskItem', attrs: { checked }, content: [documentEditorDemoParagraph(text)] };
}

/** A heading, a paragraph, a list and a task list, which the web and native demos both open with. */
export const documentEditorDemoContent: DocJSON = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Weekend in Hoi An' }] },
    documentEditorDemoParagraph('Select text to format it, or type / on an empty line to add a block.'),
    {
      type: 'bulletList',
      content: [
        { type: 'listItem', content: [documentEditorDemoParagraph('The old town by lantern light')] },
        { type: 'listItem', content: [documentEditorDemoParagraph('An Bang beach in the morning')] },
      ],
    },
    {
      type: 'taskList',
      content: [
        documentEditorDemoTask('Book the bus from Da Nang', true),
        documentEditorDemoTask('Pack a rain jacket', false),
      ],
    },
  ],
};
