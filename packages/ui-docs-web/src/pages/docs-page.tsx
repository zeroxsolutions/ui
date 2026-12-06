import type { TableOfContents } from 'fumadocs-core/toc';
import type { ReactNode } from 'react';

import {
  ArticleActions,
  ArticleBody,
  ArticleCopy,
  ArticleDescription,
  ArticleHeader,
  ArticleTitle,
} from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/article';
import { SitePage, SitePagePager, SitePageSteps } from '@zeroxsolutions/ui/site/components/layout/site-page';
import type { DocsPageSteps } from '@zeroxsolutions/ui/site/lib/docs-pages';

import { BaseSwitcher } from '../components/navigation/base-switcher';
import { componentRoute, componentsRoute } from '../routes';

interface DocsPageProps {
  /** The docs page the route loaded: its URL, and its frontmatter title and description. */
  page: { url: string; data: { title: string; description?: string } };
  /** The page as Markdown, which Copy page copies; what the page's `.md` URL serves. */
  markdown: string;
  /** The pages before and after it, which the header and the pager link. */
  steps: DocsPageSteps;
  /** The page's headings, listed beside it. */
  toc: TableOfContents;
  /** The page's compiled body, rendered with the docs' MDX components. */
  children: ReactNode;
}

/** One web docs page; a component's page and the components index carry the base tabs under the description. */
function DocsPage({ page, markdown, steps, toc, children }: DocsPageProps): ReactNode {
  const onComponents = Boolean(componentRoute.matcher(page.url) || componentsRoute.matcher(page.url));

  return (
    <SitePage data-slot="docs-page" toc={toc}>
      <ArticleHeader>
        <ArticleTitle>{page.data.title}</ArticleTitle>
        {page.data.description ? <ArticleDescription>{page.data.description}</ArticleDescription> : null}
        <ArticleActions>
          <ArticleCopy value={markdown} />
          <SitePageSteps {...steps} />
        </ArticleActions>
      </ArticleHeader>
      {onComponents ? <BaseSwitcher /> : null}
      <ArticleBody>{children}</ArticleBody>
      <SitePagePager {...steps} />
    </SitePage>
  );
}

export { DocsPage };
