import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';
import { FileTypeIcon } from '@/registry/bases/base-ui/components/data-display/file-type-icon';
import { FontPreview } from '@/registry/bases/base-ui/components/data-display/font-preview';
import { ImagePreview, ImagePreviewImage } from '@/registry/bases/base-ui/components/data-display/image-preview';
import { MarkdownView } from '@/registry/bases/base-ui/components/data-display/markdown-view';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/registry/bases/base-ui/ui/empty';
import { ScrollArea } from '@/registry/bases/base-ui/ui/scroll-area';
import { CodeMirrorPane } from '../shared/code-mirror/index';

/**
 * A file, already classified into how it should be shown. The discriminant
 * `view` is decided upstream (a registry, or the {@link fileView} helper) — this
 * component routes, it does not guess.
 */
type RoutedFile =
  | { path: string; view: 'code'; text: string; language?: string }
  | { path: string; view: 'markdown'; text: string }
  | { path: string; view: 'image'; src: string; alt?: string }
  | { path: string; view: 'font'; src: string; format?: string }
  | { path: string; view: 'binary' };

/** The view kind a file is routed to. */
type FileView = RoutedFile['view'];

const EXTENSION_TO_LANGUAGE: Record<string, string> = {
  js: 'javascript',
  jsx: 'jsx',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  tsx: 'tsx',
  py: 'python',
  rb: 'ruby',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  cs: 'csharp',
  php: 'php',
  swift: 'swift',
  lua: 'lua',
  sql: 'sql',
  sh: 'shellscript',
  bash: 'shellscript',
  zsh: 'shellscript',
  html: 'html',
  xml: 'xml',
  css: 'css',
  scss: 'scss',
  less: 'less',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'toml',
  ini: 'ini',
  env: 'ini',
  dockerfile: 'dockerfile',
};

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'bmp', 'ico']);
const FONT_EXTENSIONS = new Set(['woff', 'woff2', 'ttf', 'otf', 'eot']);

function extensionOf(path: string): string {
  const base = path.split(/[\\/]/).pop() ?? path;
  const dot = base.lastIndexOf('.');
  return dot <= 0 ? '' : base.slice(dot + 1).toLowerCase();
}

/** How a file's view kind and (for code) language id are derived. */
interface FileViewKind {
  view: FileView;
  language?: string;
}

/**
 * A sensible default classification for a path by its extension: images and
 * fonts to their previews, Markdown and known code/data to an editor (Markdown
 * is editable code by default — the preview is opt-in via the `markdown` view),
 * everything else to the binary fallback. Convenience for call-sites that don't
 * already know `view` — pass an explicit {@link RoutedFile} to override.
 */
function fileView(path: string): FileViewKind {
  const extension = extensionOf(path);
  if (IMAGE_EXTENSIONS.has(extension)) return { view: 'image' };
  if (FONT_EXTENSIONS.has(extension)) return { view: 'font' };
  if (extension === 'md' || extension === 'mdx' || extension === 'markdown') {
    return { view: 'code', language: 'markdown' };
  }
  if (extension in EXTENSION_TO_LANGUAGE) {
    return { view: 'code', language: EXTENSION_TO_LANGUAGE[extension] };
  }
  return { view: 'binary' };
}

interface FileContentProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onChange'> {
  /** The file to display, already classified by `view`. */
  file: RoutedFile;
  /** Render an editable file read-only. */
  readOnly?: boolean;
  /** Fired with new text when an editable (`code`) file is edited. */
  onTextChange?: (text: string) => void;
  /** Replaces the default empty state for the `binary` view. */
  children?: React.ReactNode;
}

/**
 * Picks the right viewer for a {@link RoutedFile} — code → `CodeMirrorPane`,
 * markdown → `MarkdownView`, image → `ImagePreview`, font → `FontPreview`, else
 * → an `Empty` naming the file. The type-aware heart of the editor; carries no app
 * knowledge or copy (override the binary fallback via `children`). Fills the
 * space it is given.
 */
function FileContent({
  file,
  readOnly,
  onTextChange,
  children,
  className,
  ...props
}: FileContentProps): React.ReactNode {
  let content: React.ReactNode;
  switch (file.view) {
    case 'code':
      content = (
        <CodeMirrorPane
          label={file.path}
          value={file.text}
          language={file.language}
          readOnly={readOnly}
          onValueChange={onTextChange}
        />
      );
      break;
    case 'markdown':
      content = (
        <ScrollArea className="size-full">
          <div className="p-4">
            <MarkdownView>{file.text}</MarkdownView>
          </div>
        </ScrollArea>
      );
      break;
    case 'image':
      content = (
        <ImagePreview>
          <ImagePreviewImage src={file.src} alt={file.alt} />
        </ImagePreview>
      );
      break;
    case 'font':
      content = (
        <ScrollArea className="size-full">
          <div className="p-6">
            <FontPreview src={file.src} format={file.format} />
          </div>
        </ScrollArea>
      );
      break;
    case 'binary':
      content = children ?? (
        <Empty className="size-full">
          <EmptyHeader>
            <EmptyMedia>
              <FileTypeIcon name={file.path} className="text-muted-foreground size-12" />
            </EmptyMedia>
            <EmptyTitle className="max-w-xs truncate">{file.path}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      );
      break;
  }

  return (
    <div data-slot="file-content" data-view={file.view} className={cn('size-full', className)} {...props}>
      {content}
    </div>
  );
}

export { FileContent, fileView };
export type { FileContentProps, FileView, FileViewKind, RoutedFile };
