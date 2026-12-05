'use client';

import type { ReactNode } from 'react';
import { useEditorTheme } from '../../shared/theme/editor-theme-context';
import { renderMathHtml } from '@zeroxsolutions/editor-core/math/core/index';
import { cn } from '@/registry/bases/base-ui/lib/utils';

interface MathViewerProps {
  /** The LaTeX source to typeset. */
  source: string;
  /** `true` typesets a display formula in a `div`; `false` an inline one in a `span`. Default `true`. */
  displayMode?: boolean;
  className?: string;
}

/**
 * A stored formula, read-only, in the active editor theme's colour. KaTeX typesets on the server as in the browser,
 * so the first paint holds the formula; an invalid source is typeset leniently, its error drawn in place rather
 * than blanking the formula.
 */
function MathViewer({ source, displayMode = true, className }: MathViewerProps): ReactNode {
  const { variant } = useEditorTheme();
  const html = renderMathHtml(source, { displayMode });

  if (displayMode) {
    return (
      <div
        data-slot="math-viewer"
        className={cn('flex justify-center overflow-x-auto', className)}
        style={{ color: variant.math.color }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return (
    <span
      data-slot="math-viewer"
      className={cn('inline-block align-middle', className)}
      style={{ color: variant.math.color }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export { MathViewer };
export type { MathViewerProps };
