'use client';

import { useMemo, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { withSectionsAtTop } from '@zeroxsolutions/editor-core/document/layout/index';
import { createCodecRegistry } from '@zeroxsolutions/editor-core/document/serialize/index';
import { renderToReact } from '../serialize/render-to-react';
import { defaultEditorTheme } from '../../shared/theme/default-theme';
import { EditorThemeContext, type EditorThemeContextValue } from '../../shared/theme/editor-theme-context';
import type { IEditorTheme, ThemeMode } from '../../shared/theme/types/editor-theme';
import type { EditorFeature, DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { documentContentVariants } from './document-content';

type DocumentViewerProps = Omit<ComponentProps<'div'>, 'children'> & {
  doc: DocJSON;
  /** The features whose codecs draw the document's nodes, the same the editor was given. */
  features?: EditorFeature[];
  /** Themes the document apart from the page around it; with `forcedMode` alone, the default theme. */
  theme?: IEditorTheme;
  /** The mode the theme draws in, whatever the page's. Default with a `theme`: `light`. */
  forcedMode?: ThemeMode;
};

/**
 * The static, SSR-safe render of a stored document, through each node's `toReact` codec. No editing engine is built
 * and none is imported into this module's graph, so it renders on the server without a browser-only runtime. A
 * document that needs its blocks' live read interactions (a toggle that opens, a code block's copy) is a
 * `DocumentEditor` with `editable={false}`.
 */
function DocumentViewer({
  doc,
  features = [],
  theme,
  forcedMode,
  className,
  ...props
}: DocumentViewerProps): ReactNode {
  const registry = useMemo(() => createCodecRegistry(features), [features]);
  // A section below the top draws as its blocks, as the editor opens it.
  const tree = renderToReact(withSectionsAtTop(doc), registry);
  const inner = (
    <div
      data-slot="document-viewer"
      data-editor="document"
      className={cn(documentContentVariants(), className)}
      {...props}
    >
      {tree}
    </div>
  );

  if (!theme && !forcedMode) return inner;

  const resolvedTheme = theme ?? defaultEditorTheme;
  const mode: ThemeMode = forcedMode ?? 'light';
  const value: EditorThemeContextValue = {
    theme: resolvedTheme,
    mode,
    variant: mode === 'dark' ? resolvedTheme.dark : resolvedTheme.light,
  };
  return <EditorThemeContext.Provider value={value}>{inner}</EditorThemeContext.Provider>;
}

export { DocumentViewer };
export type { DocumentViewerProps };
