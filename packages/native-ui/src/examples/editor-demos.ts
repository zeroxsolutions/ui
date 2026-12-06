import type { ComponentType } from 'react';

import { DocumentEditorDemo } from './document-editor-demo';
import { DocumentEditorTableDemo } from './document-editor-table-demo';
import { EmailEditorDemo } from './email-editor-demo';
import { EmailEditorReadOnlyDemo } from './email-editor-read-only-demo';
import { SmsEditorDemo } from './sms-editor-demo';

/**
 * The editors' demos by name, as `demos` holds the rest. On the web a DOM component draws inline, so each of these
 * carries the whole web editor; the preview loads this module only when it draws one, in a chunk of its own, which
 * keeps the editor out of the chunks every demo's page loads.
 */
const editorDemos: Readonly<Record<string, ComponentType>> = {
  'document-editor-demo': DocumentEditorDemo,
  'document-editor-table-demo': DocumentEditorTableDemo,
  'email-editor-demo': EmailEditorDemo,
  'email-editor-read-only-demo': EmailEditorReadOnlyDemo,
  'sms-editor-demo': SmsEditorDemo,
};

export { editorDemos };
