/**
 * The multi-file code editor. `MultiFileCodeEditor` and its parts hold the open files and the active one; `FileContent` draws
 * one file in the view it is classified for.
 */
export {
  MultiFileCodeEditor,
  MultiFileCodeEditorContent,
  MultiFileCodeEditorEmpty,
  useMultiFileMultiFileCodeEditor,
} from './multi-file-code-editor';
export type { MultiFileCodeEditorContentProps, MultiFileCodeEditorProps } from './multi-file-code-editor';

export { FileContent, fileView } from './file-content';
export type { FileContentProps, FileView, FileViewKind, RoutedFile } from './file-content';
