import type { TableOfContents } from 'fumadocs-core/toc';
import type { ReactNode } from 'react';

import {
  ArticleActions,
  ArticleBody,
  ArticleDescription,
  ArticleHeader,
  ArticleTitle,
} from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/article';
import { SitePage, SitePagePager, SitePageSteps } from '@zeroxsolutions/ui/site/components/layout/site-page';
import type { DocsPageSteps } from '@zeroxsolutions/ui/site/lib/docs-pages';
import type { PlatformStyle } from '@zeroxsolutions/ui/site/types/platform';

import { NativeCopyPage } from '../components/general/native-copy-page';

interface NativeDocsPageProps {
  /** The native docs page the route loaded: its frontmatter title and description. */
  page: { url: string; data: { title: string; description?: string } };
  /** The page as Markdown in each native style, which Copy page copies in the style the page shows. */
  markdown: Record<PlatformStyle<'native'>, string>;
  /** The pages before and after it, a component's under the default engine; the page itself names none. */
  steps: DocsPageSteps;
  /** The page's headings, listed beside it. */
  toc: TableOfContents;
  /** The page's compiled body, rendered with the native MDX components. */
  children: ReactNode;
}

/** One native docs page, whose path holds no engine. */
function NativeDocsPage({ page, markdown, steps, toc, children }: NativeDocsPageProps): ReactNode {
  return (
    <SitePage data-slot="native-docs-page" toc={toc}>
      <ArticleHeader>
        <ArticleTitle>{page.data.title}</ArticleTitle>
        {page.data.description ? <ArticleDescription>{page.data.description}</ArticleDescription> : null}
        <ArticleActions>
          <NativeCopyPage markdown={markdown} />
          <SitePageSteps {...steps} />
        </ArticleActions>
      </ArticleHeader>
      <ArticleBody>{children}</ArticleBody>
      <SitePagePager {...steps} />
    </SitePage>
  );
}

export { NativeDocsPage };
