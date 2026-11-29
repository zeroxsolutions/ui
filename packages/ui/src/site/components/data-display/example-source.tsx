'use client';

import type { ComponentProps, ReactNode } from 'react';

import { ComponentPreviewCode } from '../../../../registry/bases/base-ui/components/layout/component-preview';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { Button } from '../../../../registry/bases/base-ui/ui/button';
import { CollapsibleTrigger } from '../../../../registry/bases/base-ui/ui/collapsible';

import { ComponentSource } from './component-source';
import {
  SourceCodeCardActions,
  SourceCodeCardCode,
  SourceCodeCardContent,
  SourceCodeCardCopy,
  SourceCodeCardHeader,
  SourceCodeCardLanguage,
  SourceCodeCardLineNumbers,
  SourceCodeCardTitle,
  SourceCodeCardTrigger,
} from './source-code-card';

/**
 * How many of the source's first lines show before `View code`. `--example-source-excerpt-height` is this excerpt's
 * own measured height, so a change here needs that measurement retaken.
 */
const EXCERPT_LINES = 3;

interface ExampleSourceProps extends ComponentProps<typeof ComponentPreviewCode> {
  /** A demo name in the examples index. */
  name: string;
  /**
   * The demo's source, its language and its lines, packed by `packHighlightLines`, which `rehypeDocsCode`
   * sets as the page compiles.
   */
  code?: string;
  language?: string;
  lines?: string;
}

/**
 * A demo's source under its preview: one block with its language, copy button and toggle, showing
 * its first lines until `View code` opens it to the whole file; the header's own trigger closes it
 * again. The header is the same open and closed.
 */
function ExampleSource({ name, code, language, lines, className, ...props }: ExampleSourceProps): ReactNode {
  const source = { name, code, language, lines, variant: 'flush' } as const;
  return (
    <ComponentPreviewCode
      data-slot="example-source"
      // Measured from the rendered excerpt (its `EXCERPT_LINES` lines plus the code block's own padding)
      // at the default 16px root font size; the open block's panel starts and ends at this height so it
      // grows out of the excerpt rather than from zero.
      className={cn('bg-code dark:bg-code [--example-source-excerpt-height:4.90625rem]', className)}
      {...props}
    >
      <ComponentSource {...source} defaultOpen={false}>
        <SourceCodeCardHeader>
          <SourceCodeCardTitle>
            <SourceCodeCardLanguage>{language}</SourceCodeCardLanguage>
          </SourceCodeCardTitle>
          <SourceCodeCardActions>
            <SourceCodeCardCopy />
            <SourceCodeCardTrigger />
          </SourceCodeCardActions>
        </SourceCodeCardHeader>
        <ExampleSourceExcerpt>
          <ComponentSource {...source} maxLines={EXCERPT_LINES}>
            <SourceCodeCardContent>
              <SourceCodeCardLineNumbers />
              <SourceCodeCardCode />
            </SourceCodeCardContent>
          </ComponentSource>
        </ExampleSourceExcerpt>
        <SourceCodeCardContent className="h-(--collapsible-panel-height) transition-[height] duration-200 ease-out data-ending-style:h-(--example-source-excerpt-height) data-starting-style:h-(--example-source-excerpt-height) motion-reduce:transition-none">
          <SourceCodeCardLineNumbers />
          <SourceCodeCardCode />
        </SourceCodeCardContent>
      </ComponentSource>
    </ComponentPreviewCode>
  );
}

/**
 * The source's first lines under the `View code` trigger, which opens the code block it sits in. It
 * shows once that block's own panel is gone, not the instant it starts closing, so it takes the
 * panel's place in the same frame the panel's own shrink reaches the excerpt's height, with nothing
 * to hand over: the lines on screen do not change.
 */
function ExampleSourceExcerpt({ className, children, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="example-source-excerpt"
      // Keyed on the open block's own panel being mounted (a direct child of the collapsible card),
      // not on the card's data-open: that flips at once on close, while the panel stays mounted for
      // its own 200ms exit. The `>` excludes the excerpt's own nested code block, which is always
      // mounted and would otherwise match every time.
      className={cn('relative group-has-[>[data-slot=source-code-card-content]]/collapsible-card:hidden', className)}
      {...props}
    >
      {/* An excerpt, not a scroller: its overflow clips, and it takes no focus. */}
      <div inert className="overflow-hidden">
        {children}
      </div>
      <div className="from-code via-code/60 absolute inset-0 flex items-center justify-center bg-linear-to-t to-transparent">
        <CollapsibleTrigger render={<Button variant="outline" size="sm" />}>View code</CollapsibleTrigger>
      </div>
    </div>
  );
}

export { ExampleSource };
