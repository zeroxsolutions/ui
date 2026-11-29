'use client';

import type { ComponentProps, ReactNode } from 'react';

import { CopyButton } from '@/registry/bases/base-ui/components/feedback/copy-button';
import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * One page of a docs site, an `article`. Compose its header, its body and its footer:
 *
 *   <DocsArticle>
 *     <DocsArticleHeader>
 *       <DocsArticleTitle>Install</DocsArticleTitle>
 *       <DocsArticleDescription>Add the client to an app.</DocsArticleDescription>
 *       <DocsArticleActions><DocsArticleCopy value={markdown} /></DocsArticleActions>
 *     </DocsArticleHeader>
 *     <DocsArticleBody>{page}</DocsArticleBody>
 *     <DocsArticleFooter><DocsPager next={next} /></DocsArticleFooter>
 *   </DocsArticle>
 *
 * It is a reading column of at most 640px, which the host's wrapper centres. In a column taller than the page, the
 * body takes the rest and the footer sits at the foot.
 */
function DocsArticle({ className, ...props }: ComponentProps<'article'>): ReactNode {
  return (
    <article
      data-slot="docs-article"
      className={cn(
        'flex w-full max-w-160 min-w-0 flex-col gap-6 px-4 py-6 md:px-0 lg:py-8 *:data-[slot=docs-article-body]:flex-1',
        className,
      )}
      {...props}
    />
  );
}

/** The page's title and description, with its actions at the title's end. */
function DocsArticleHeader({ className, ...props }: ComponentProps<'header'>): ReactNode {
  return (
    <header
      data-slot="docs-article-header"
      className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2', className)}
      {...props}
    />
  );
}

/** The page's heading, its `h1`. */
function DocsArticleTitle({ className, ...props }: ComponentProps<'h1'>): ReactNode {
  return (
    <h1
      data-slot="docs-article-title"
      className={cn('col-start-1 text-3xl font-semibold tracking-tight', className)}
      {...props}
    />
  );
}

/** The page's lede, under its heading. */
function DocsArticleDescription({ className, ...props }: ComponentProps<'p'>): ReactNode {
  return (
    <p
      data-slot="docs-article-description"
      className={cn('text-muted-foreground col-span-full text-balance', className)}
      {...props}
    />
  );
}

/** What a reader does with the page, such as `DocsArticleCopy`: a group named `Page actions` unless `aria-label` names it. */
function DocsArticleActions({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="docs-article-actions"
      role="group"
      aria-label="Page actions"
      className={cn('col-start-2 row-start-1 flex items-center gap-2', className)}
      {...props}
    />
  );
}

/** Copies the page, its `value`, such as its Markdown source; takes every `CopyButton` prop. */
function DocsArticleCopy({
  label = 'Copy page',
  variant = 'secondary',
  size = 'icon-sm',
  ...props
}: ComponentProps<typeof CopyButton>): ReactNode {
  return <CopyButton data-slot="docs-article-copy" label={label} variant={variant} size={size} {...props} />;
}

/** The page's compiled body. */
function DocsArticleBody({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="docs-article-body" className={cn('w-full leading-7 wrap-break-word', className)} {...props} />;
}

/** The foot of the page, such as a `DocsPager`. */
function DocsArticleFooter({ className, ...props }: ComponentProps<'footer'>): ReactNode {
  return <footer data-slot="docs-article-footer" className={cn('w-full', className)} {...props} />;
}

export {
  DocsArticle,
  DocsArticleHeader,
  DocsArticleTitle,
  DocsArticleDescription,
  DocsArticleActions,
  DocsArticleCopy,
  DocsArticleBody,
  DocsArticleFooter,
};
