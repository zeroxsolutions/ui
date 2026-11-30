'use client';

import * as React from 'react';

import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { Empty, EmptyHeader, EmptyTitle } from '@/registry/bases/base-ui/ui/empty';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { FileContent, type FileContentProps, type RoutedFile } from './file-content';

interface MultiFileCodeEditorState {
  files: RoutedFile[];
  activePath: string | undefined;
  setActivePath: (path: string) => void;
  activeFile: RoutedFile | undefined;
  readOnly: boolean;
  onFileTextChange?: (path: string, text: string) => void;
}

const [MultiFileCodeEditorProvider, useMultiFileMultiFileCodeEditorPart] =
  createFamilyContext<MultiFileCodeEditorState>('MultiFileCodeEditor');

/**
 * The editor's shared state: the open files, which one is active, and the edit callback. Bind the active path to a
 * `FileTree` (`value`/`onValueChange`) or a `CommandMenu`, so each tracks the one selection the content pane draws.
 * @throws {Error} outside a `MultiFileCodeEditor`
 */
function useMultiFileMultiFileCodeEditor(): MultiFileCodeEditorState {
  return useMultiFileMultiFileCodeEditorPart('useMultiFileMultiFileCodeEditor');
}

function useControllableState<T>(
  controlled: T | undefined,
  defaultValue: T | undefined,
  onChange?: (value: T) => void,
): [T | undefined, (value: T) => void] {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const isControlled = controlled !== undefined;
  const value = isControlled ? controlled : uncontrolled;
  const setValue = React.useCallback(
    (next: T) => {
      if (!isControlled) setUncontrolled(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );
  return [value, setValue];
}

interface MultiFileCodeEditorProps extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The open files, each already classified by `view`. */
  files: RoutedFile[];
  /** Active file path (controlled). */
  value?: string;
  /** Initial active file path (uncontrolled). */
  defaultValue?: string;
  /** Fired when the active file changes. */
  onValueChange?: (path: string) => void;
  /** Fired when an editable file's text changes; carries the file's path. */
  onFileTextChange?: (path: string, text: string) => void;
  /** Render every file read-only. */
  readOnly?: boolean;
  /** The host's layout: a tree, a command menu and `MultiFileCodeEditorContent`, which is drawn alone given none. */
  children?: React.ReactNode;
}

/**
 * A multi-file code editor: it holds the open files and the active one, and leaves the layout inside it to the
 * host, which reads them with {@link useMultiFileMultiFileCodeEditor}. It keeps no text and no dirty state; the host owns the files
 * and reacts to `onFileTextChange`.
 */
function MultiFileCodeEditor({
  files,
  value,
  defaultValue,
  onValueChange,
  onFileTextChange,
  readOnly = false,
  children,
  ...props
}: MultiFileCodeEditorProps): React.ReactNode {
  const [activePath, setActivePath] = useControllableState(value, defaultValue, onValueChange);
  const activeFile = React.useMemo(() => files.find((file) => file.path === activePath), [files, activePath]);
  const state = React.useMemo<MultiFileCodeEditorState>(
    () => ({ files, activePath, setActivePath, activeFile, readOnly, onFileTextChange }),
    [files, activePath, setActivePath, activeFile, readOnly, onFileTextChange],
  );
  return (
    <div data-slot="multi-file-code-editor" {...props}>
      <MultiFileCodeEditorProvider value={state}>
        {children ?? <MultiFileCodeEditorContent />}
      </MultiFileCodeEditorProvider>
    </div>
  );
}

interface MultiFileCodeEditorContentProps extends Omit<FileContentProps, 'file' | 'readOnly' | 'onTextChange'> {
  /** What the pane shows while no file is active, such as a `MultiFileCodeEditorEmpty`. */
  children?: React.ReactNode;
}

/** The active file in the view it is classified for, its edits handed to `onFileTextChange`. */
function MultiFileCodeEditorContent({
  className,
  children,
  ...props
}: MultiFileCodeEditorContentProps): React.ReactNode {
  const { activeFile, readOnly, onFileTextChange } = useMultiFileMultiFileCodeEditorPart('MultiFileCodeEditorContent');
  if (!activeFile) {
    return (
      <div data-slot="multi-file-code-editor-content" className={cn('size-full', className)} {...props}>
        {children}
      </div>
    );
  }
  return (
    <FileContent
      data-slot="multi-file-code-editor-content"
      className={className}
      {...props}
      file={activeFile}
      readOnly={readOnly}
      onTextChange={(text) => onFileTextChange?.(activeFile.path, text)}
    />
  );
}

/** What the editor says while no file is active, in its children; it draws nothing once one is. */
function MultiFileCodeEditorEmpty({ children, ...props }: React.ComponentProps<typeof Empty>): React.ReactNode {
  const { activeFile } = useMultiFileMultiFileCodeEditorPart('MultiFileCodeEditorEmpty');
  if (activeFile) return null;
  return (
    <Empty data-slot="multi-file-code-editor-empty" {...props}>
      <EmptyHeader>
        <EmptyTitle>{children}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  );
}

export { MultiFileCodeEditor, MultiFileCodeEditorContent, MultiFileCodeEditorEmpty, useMultiFileMultiFileCodeEditor };
export type { MultiFileCodeEditorContentProps, MultiFileCodeEditorProps };
