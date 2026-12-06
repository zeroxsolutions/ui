'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Sigma } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/registry/bases/base-ui/ui/alert';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/registry/bases/base-ui/ui/empty';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { useMathRender } from './use-math-render';

type MathPreviewProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The LaTeX source, drawn again on each change. */
  source: string;
  /** `false` typesets the formula inline, as in running text. Default `true`. */
  displayMode?: boolean;
  /** One line with no frame and a terse empty state, for the inline popover. */
  compact?: boolean;
};

/**
 * The live formula of a LaTeX source, in the active editor theme's colour. A source that fails to parse keeps the
 * last formula that did and shows the parse message in a destructive alert under it; an empty source shows an
 * empty state instead.
 */
function MathPreview({
  source,
  displayMode = true,
  compact = false,
  className,
  ...props
}: MathPreviewProps): ReactNode {
  const { html, status, error, color } = useMathRender(source, { displayMode });

  return (
    <div data-slot="math-preview" className={cn('flex flex-col gap-2', !compact && 'min-h-32', className)} {...props}>
      {status === 'empty' ? (
        compact ? (
          <span className="text-muted-foreground text-sm italic">Empty formula</span>
        ) : (
          <Empty className="min-h-32">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Sigma />
              </EmptyMedia>
              <EmptyTitle>No formula yet</EmptyTitle>
              <EmptyDescription>Write LaTeX to render a formula.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )
      ) : (
        <div
          className={cn('flex flex-1 items-center justify-center overflow-x-auto', !compact && 'p-4')}
          // KaTeX's glyphs draw in `currentColor`.
          style={{ color }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}

      {status === 'error' && (
        <Alert variant="destructive">
          <AlertTitle>Invalid formula</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

export { MathPreview };
export type { MathPreviewProps };
