import type { TableOfContents } from 'fumadocs-core/toc';
import { ViewTransition, type ComponentProps, type ReactNode } from 'react';

import { DocsArticle, DocsArticleFooter } from '../../../../registry/bases/base-ui/components/layout/docs-article';
import {
  DocsLayout,
  DocsLayoutAside,
  DocsLayoutMain,
} from '../../../../registry/bases/base-ui/components/layout/docs-layout';
import {
  DocsPager,
  DocsPagerNext,
  DocsPagerPrevious,
} from '../../../../registry/bases/base-ui/components/navigation/docs-pager';
import { DocsToc, DocsTocItem, DocsTocTitle } from '../../../../registry/bases/base-ui/components/navigation/docs-toc';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { ScrollArea } from '../../../../registry/bases/base-ui/ui/scroll-area';
import type { DocsPageSteps } from '../../lib/docs-pages';
import { nodeText } from '../../lib/node-text';

interface SitePageProps extends ComponentProps<typeof DocsLayout> {
  /** The page's headings, listed in the column beside it. */
  toc: TableOfContents;
}

/**
 * One docs page, an article beside its headings. Compose a `DocsArticleHeader` and a `DocsArticleBody`, then a
 * `SitePagePager`. Every docs page renders through it, whichever platform's.
 */
function SitePage({ toc, className, children, ...props }: SitePageProps): ReactNode {
  return (
    <DocsLayout data-slot="site-page" className={cn('group/site-page flex-1', className)} {...props}>
      <DocsLayoutMain className="flex justify-center">
        {/* `enter`/`exit` are "none" because this name has no partner on a page without a docs column
            (such as home or blocks): unpaired, the browser would otherwise fade the column in or out
            over the page it is leaving or arriving on. Paired with another docs page's, `share` (left
            at its default) still crossfades the two, per the view-transition rules in global.css. */}
        <ViewTransition name="docs-content" enter="none" exit="none">
          <DocsArticle>{children}</DocsArticle>
        </ViewTransition>
      </DocsLayoutMain>
      {/* Drawn on a page with no heading too, so every page's article is centred in the same column. */}
      <DocsLayoutAside>
        {toc.length > 0 ? (
          <div className="site-rail z-30 flex flex-col overflow-hidden py-6 lg:py-8">
            <ScrollArea className="min-h-0 **:data-[slot=scroll-area-viewport]:overscroll-none">
              <DocsToc items={toc.map(({ title, url, depth }) => ({ title: nodeText(title), url, depth }))}>
                <DocsTocTitle>On this page</DocsTocTitle>
                {toc.map(({ title, url, depth }) => (
                  <DocsTocItem key={url} href={url} depth={depth}>
                    {title}
                  </DocsTocItem>
                ))}
              </DocsToc>
            </ScrollArea>
          </div>
        ) : null}
      </DocsLayoutAside>
    </DocsLayout>
  );
}

/** The header's icon links to the pages before and after; nothing for a page with neither. */
function SitePageSteps({ previous, next }: DocsPageSteps): ReactNode {
  if (!previous && !next) return null;
  return (
    <DocsPager data-slot="site-page-steps" variant="icon" aria-label="Previous and next pages">
      {previous && <DocsPagerPrevious href={previous.url} label="Previous page" />}
      {next && <DocsPagerNext href={next.url} label="Next page" />}
    </DocsPager>
  );
}

/** The foot's links to the pages before and after, from the small breakpoint; nothing for a page with neither. */
function SitePagePager({ previous, next }: DocsPageSteps): ReactNode {
  if (!previous && !next) return null;
  return (
    <DocsArticleFooter data-slot="site-page-pager" className="hidden h-16 items-center sm:flex">
      <DocsPager previous={previous} next={next} />
    </DocsArticleFooter>
  );
}

export { SitePage, SitePageSteps, SitePagePager };
