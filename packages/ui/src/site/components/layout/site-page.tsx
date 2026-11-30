import type { TableOfContents } from 'fumadocs-core/toc';
import { ViewTransition, type ComponentProps, type ReactNode } from 'react';

import { Article, ArticleFooter } from '../../../../registry/bases/base-ui/components/layout/article';
import {
  ThreeColumnLayout,
  ThreeColumnLayoutAside,
  ThreeColumnLayoutMain,
} from '../../../../registry/bases/base-ui/components/layout/three-column-layout';
import {
  IconPager,
  IconPagerNext,
  IconPagerPrevious,
} from '../../../../registry/bases/base-ui/components/navigation/icon-pager';
import {
  MarkerTableOfContents,
  MarkerTableOfContentsItem,
  MarkerTableOfContentsTitle,
} from '../../../../registry/bases/base-ui/components/navigation/marker-table-of-contents';
import { TextPager } from '../../../../registry/bases/base-ui/components/navigation/text-pager';
import { ScrollArea } from '../../../../registry/bases/base-ui/ui/scroll-area';
import type { DocsPageSteps } from '../../lib/docs-pages';
import { nodeText } from '../../lib/node-text';

interface SitePageProps extends ComponentProps<typeof ThreeColumnLayout> {
  /** The page's headings, listed in the column beside it. */
  toc: TableOfContents;
}

/**
 * One docs page, an article beside its headings. Compose an `ArticleHeader` and an `ArticleBody`, then a
 * `SitePagePager`. Every docs page renders through it, whichever platform's.
 */
function SitePage({ toc, children, ...props }: SitePageProps): ReactNode {
  return (
    <ThreeColumnLayout data-slot="site-page" data-site-page="" {...props}>
      <ThreeColumnLayoutMain className="flex justify-center">
        {/* `enter`/`exit` are "none" because this name has no partner on a page without a docs column
            (such as home or blocks): unpaired, the browser would otherwise fade the column in or out
            over the page it is leaving or arriving on. Paired with another docs page's, `share` (left
            at its default) still crossfades the two, per the view-transition rules in global.css. */}
        <ViewTransition name="docs-content" enter="none" exit="none">
          <Article>{children}</Article>
        </ViewTransition>
      </ThreeColumnLayoutMain>
      {/* Drawn on a page with no heading too, so every page's article is centred in the same column. */}
      <ThreeColumnLayoutAside>
        {toc.length > 0 ? (
          <div className="site-rail z-30 flex flex-col overflow-hidden py-6 lg:py-8">
            <ScrollArea className="min-h-0 **:data-[slot=scroll-area-viewport]:overscroll-none">
              <MarkerTableOfContents
                items={toc.map(({ title, url, depth }) => ({ title: nodeText(title), url, depth }))}
              >
                <MarkerTableOfContentsTitle>On this page</MarkerTableOfContentsTitle>
                {toc.map(({ title, url, depth }) => (
                  <MarkerTableOfContentsItem key={url} href={url} depth={depth}>
                    {title}
                  </MarkerTableOfContentsItem>
                ))}
              </MarkerTableOfContents>
            </ScrollArea>
          </div>
        ) : null}
      </ThreeColumnLayoutAside>
    </ThreeColumnLayout>
  );
}

/** The header's icon links to the pages before and after; nothing for a page with neither. */
function SitePageSteps({ previous, next }: DocsPageSteps): ReactNode {
  if (!previous && !next) return null;
  return (
    <IconPager data-slot="site-page-steps" aria-label="Previous and next pages">
      {previous && <IconPagerPrevious href={previous.url} label="Previous page" />}
      {next && <IconPagerNext href={next.url} label="Next page" />}
    </IconPager>
  );
}

/** The foot's links to the pages before and after, from the small breakpoint; nothing for a page with neither. */
function SitePagePager({ previous, next }: DocsPageSteps): ReactNode {
  if (!previous && !next) return null;
  return (
    <ArticleFooter data-slot="site-page-pager" className="hidden h-16 items-center sm:flex">
      <TextPager previous={previous} next={next} />
    </ArticleFooter>
  );
}

export { SitePage, SitePageSteps, SitePagePager };
