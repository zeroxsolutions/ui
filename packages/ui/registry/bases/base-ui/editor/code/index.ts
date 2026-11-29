/**
 * The multi-file code editor. `CodeEditor` and its parts hold the open files and the active one; `FileContent` draws
 * one file in the view it is classified for.
 */
export { CodeEditor, CodeEditorContent, CodeEditorEmpty, useCodeEditor } from './code-editor';
export type { CodeEditorContentProps, CodeEditorProps } from './code-editor';

export { FileContent, fileView } from './file-content';
export type { FileContentProps, FileView, FileViewKind, RoutedFile } from './file-content';
