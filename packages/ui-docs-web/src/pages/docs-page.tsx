import type { TableOfContents } from 'fumadocs-core/toc';
import type { ReactNode } from 'react';

import {
  DocsArticleActions,
  DocsArticleBody,
  DocsArticleCopy,
  DocsArticleDescription,
  DocsArticleHeader,
  DocsArticleTitle,
} from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/docs-article';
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
      <DocsArticleHeader>
        <DocsArticleTitle>{page.data.title}</DocsArticleTitle>
        {page.data.description ? <DocsArticleDescription>{page.data.description}</DocsArticleDescription> : null}
        <DocsArticleActions>
          <DocsArticleCopy value={markdown} />
          <SitePageSteps {...steps} />
        </DocsArticleActions>
      </DocsArticleHeader>
      {onComponents ? <BaseSwitcher /> : null}
      <DocsArticleBody>{children}</DocsArticleBody>
      <SitePagePager {...steps} />
    </SitePage>
  );
}

export { DocsPage };
