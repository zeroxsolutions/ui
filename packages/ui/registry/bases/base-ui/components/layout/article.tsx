'use client';

import type { ComponentProps, ReactNode } from 'react';

import { CopyButton } from '@/registry/bases/base-ui/components/feedback/copy-button';
import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * One page of a docs site, an `article`. Compose its header, its body and its footer:
 *
 *   <Article>
 *     <ArticleHeader>
 *       <ArticleTitle>Install</ArticleTitle>
 *       <ArticleDescription>Add the client to an app.</ArticleDescription>
 *       <ArticleActions><ArticleCopy value={markdown} /></ArticleActions>
 *     </ArticleHeader>
 *     <ArticleBody>{page}</ArticleBody>
 *     <ArticleFooter><TextPager next={next} /></ArticleFooter>
 *   </Article>
 *
 * It is a reading column of at most 640px, which the host's wrapper centres. In a column taller than the page, the
 * body takes the rest and the footer sits at the foot.
 */
function Article({ className, ...props }: ComponentProps<'article'>): ReactNode {
  return (
    <article
      data-slot="article"
      className={cn(
        'flex w-full max-w-160 min-w-0 flex-col gap-6 px-4 py-6 md:px-0 lg:py-8 *:data-[slot=article-body]:flex-1',
        className,
      )}
      {...props}
    />
  );
}

/** The page's title and description, with its actions at the title's end. */
function ArticleHeader({ className, ...props }: ComponentProps<'header'>): ReactNode {
  return (
    <header
      data-slot="article-header"
      className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2', className)}
      {...props}
    />
  );
}

/** The page's heading, its `h1`. */
function ArticleTitle({ className, ...props }: ComponentProps<'h1'>): ReactNode {
  return (
    <h1
      data-slot="article-title"
      className={cn('col-start-1 text-3xl font-semibold tracking-tight', className)}
      {...props}
    />
  );
}

/** The page's lede, under its heading. */
function ArticleDescription({ className, ...props }: ComponentProps<'p'>): ReactNode {
  return (
    <p
      data-slot="article-description"
      className={cn('text-muted-foreground col-span-full text-balance', className)}
      {...props}
    />
  );
}

/** What a reader does with the page, such as `ArticleCopy`: a group named `Page actions` unless `aria-label` names it. */
function ArticleActions({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="article-actions"
      role="group"
      aria-label="Page actions"
      className={cn('col-start-2 row-start-1 flex items-center gap-2', className)}
      {...props}
    />
  );
}

/** Copies the page, its `value`, such as its Markdown source; takes every `CopyButton` prop. */
function ArticleCopy({
  label = 'Copy page',
  variant = 'secondary',
  size = 'icon-sm',
  ...props
}: ComponentProps<typeof CopyButton>): ReactNode {
  return <CopyButton data-slot="article-copy" label={label} variant={variant} size={size} {...props} />;
}

/** The page's compiled body. */
function ArticleBody({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return <div data-slot="article-body" className={cn('w-full leading-7 wrap-break-word', className)} {...props} />;
}

/** The foot of the page, such as a `TextPager`. */
function ArticleFooter({ className, ...props }: ComponentProps<'footer'>): ReactNode {
  return <footer data-slot="article-footer" className={cn('w-full', className)} {...props} />;
}

export {
  Article,
  ArticleHeader,
  ArticleTitle,
  ArticleDescription,
  ArticleActions,
  ArticleCopy,
  ArticleBody,
  ArticleFooter,
};
