'use client';

import { useMemo, type ComponentProps, type ReactNode } from 'react';

import {
  CodeCard,
  CodeCardCode,
  CodeCardContent,
  CodeCardCopy,
  CodeCardLanguage,
  CodeCardLineNumbers,
} from '../../../../registry/bases/base-ui/components/data-display/code-card';
import {
  CollapsibleCardActions,
  CollapsibleCardHeader,
  CollapsibleCardTitle,
  CollapsibleCardTrigger,
} from '../../../../registry/bases/base-ui/components/general/collapsible-card';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { unpackHighlightLines } from '../../lib/packed-lines';

interface SourceCodeCardProps extends Omit<ComponentProps<typeof CodeCard>, 'lines'> {
  /**
   * `code`'s lines as `packHighlightLines` packed them; `'null'` shows `code` plain, and left out the block
   * highlights itself once it mounts.
   */
  lines?: string;
}

/**
 * The registry's code block and its header parts, across the client boundary their hooks need on a server-rendered
 * page. Given no children it draws the language over the code with a button that copies it; a page that shows more
 * composes a header (title: language, file; actions: copy, trigger), then content (line numbers, code).
 *
 * Its lines cross into the client packed and unpack here, because the page's flight data carries a client component's
 * props as they are passed, and the tokens written out in full make a long file's page larger than the platform
 * serves.
 */
function SourceCodeCard({ code, language, lines, children, ...props }: SourceCodeCardProps): ReactNode {
  const unpacked = useMemo(() => (lines === undefined ? undefined : unpackHighlightLines(lines, code)), [lines, code]);
  return (
    <CodeCard data-slot="source-code-card" code={code} language={language} lines={unpacked} {...props}>
      {children ?? (
        <>
          <SourceCodeCardHeader>
            <SourceCodeCardTitle>
              <SourceCodeCardLanguage>{language}</SourceCodeCardLanguage>
            </SourceCodeCardTitle>
            <SourceCodeCardActions>
              <SourceCodeCardCopy />
            </SourceCodeCardActions>
          </SourceCodeCardHeader>
          <SourceCodeCardContent>
            <SourceCodeCardCode />
          </SourceCodeCardContent>
        </>
      )}
    </CodeCard>
  );
}

/** The row over the code: its title, and its actions at the far end. */
function SourceCodeCardHeader({ className, ...props }: ComponentProps<typeof CollapsibleCardHeader>): ReactNode {
  return (
    <CollapsibleCardHeader
      data-slot="source-code-card-header"
      className={cn('has-data-[slot=source-code-card-actions]:justify-between', className)}
      {...props}
    />
  );
}

/** What the code is: its language, then its file. */
function SourceCodeCardTitle(props: ComponentProps<typeof CollapsibleCardTitle>): ReactNode {
  return <CollapsibleCardTitle data-slot="source-code-card-title" {...props} />;
}

/** The code's language as its icon and name; its children replace the name. */
function SourceCodeCardLanguage(props: ComponentProps<typeof CodeCardLanguage>): ReactNode {
  return <CodeCardLanguage data-slot="source-code-card-language" {...props} />;
}

/** A file's name in the title, beside its language; it truncates when the header is narrow. */
function SourceCodeCardFile({ className, ...props }: ComponentProps<'span'>): ReactNode {
  return <span data-slot="source-code-card-file" className={cn('min-w-0 truncate font-mono', className)} {...props} />;
}

/** The header's buttons. */
function SourceCodeCardActions(props: ComponentProps<typeof CollapsibleCardActions>): ReactNode {
  return <CollapsibleCardActions data-slot="source-code-card-actions" {...props} />;
}

/** Copies the code. */
function SourceCodeCardCopy(props: ComponentProps<typeof CodeCardCopy>): ReactNode {
  return <CodeCardCopy data-slot="source-code-card-copy" {...props} />;
}

/** Folds the code away and back. */
function SourceCodeCardTrigger(props: ComponentProps<typeof CollapsibleCardTrigger>): ReactNode {
  return <CollapsibleCardTrigger data-slot="source-code-card-trigger" {...props} />;
}

/** The code's scroller, beside its line numbers where it has them. */
function SourceCodeCardContent({ className, ...props }: ComponentProps<typeof CodeCardContent>): ReactNode {
  return (
    <CodeCardContent
      data-slot="source-code-card-content"
      className={cn(
        '[&_pre]:has-data-[slot=source-code-card-line-numbers]:flex [&_pre]:has-data-[slot=source-code-card-line-numbers]:gap-4',
        className,
      )}
      {...props}
    />
  );
}

/** A number for each line of the code, hidden from assistive technology and left out of a copy. */
function SourceCodeCardLineNumbers(props: ComponentProps<typeof CodeCardLineNumbers>): ReactNode {
  return <CodeCardLineNumbers data-slot="source-code-card-line-numbers" {...props} />;
}

/** The code, painted with its lines. */
function SourceCodeCardCode(props: ComponentProps<typeof CodeCardCode>): ReactNode {
  return <CodeCardCode data-slot="source-code-card-code" {...props} />;
}

export {
  SourceCodeCard,
  SourceCodeCardHeader,
  SourceCodeCardTitle,
  SourceCodeCardLanguage,
  SourceCodeCardFile,
  SourceCodeCardActions,
  SourceCodeCardCopy,
  SourceCodeCardTrigger,
  SourceCodeCardContent,
  SourceCodeCardLineNumbers,
  SourceCodeCardCode,
};
