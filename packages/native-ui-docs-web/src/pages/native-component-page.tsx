import type { TableOfContents } from 'fumadocs-core/toc';
import type { ReactNode } from 'react';

import {
  DocsArticleActions,
  DocsArticleBody,
  DocsArticleDescription,
  DocsArticleHeader,
  DocsArticleTitle,
} from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/docs-article';
import { SitePage, SitePagePager, SitePageSteps } from '@zeroxsolutions/ui/site/components/layout/site-page';
import type { DocsPageSteps } from '@zeroxsolutions/ui/site/lib/docs-pages';
import type { PlatformStyle } from '@zeroxsolutions/ui/site/types/platform';

import { NativeCopyPage } from '../components/general/native-copy-page';
import { EngineSwitcher } from '../components/navigation/engine-switcher';

interface NativeComponentPageProps {
  /** The native component page the route loaded: its frontmatter title and description. */
  page: { url: string; data: { title: string; description?: string } };
  /** The page as Markdown in each native style, under the page's engine. */
  markdown: Record<PlatformStyle<'native'>, string>;
  /** The pages before and after it under its engine, which the header and the pager link. */
  steps: DocsPageSteps;
  /** The page's headings, listed beside it. */
  toc: TableOfContents;
  /** The page's compiled body, rendered with the native MDX components bound to the page's engine. */
  children: ReactNode;
}

/** One native component's page under one engine, the engine tabs under its description. */
function NativeComponentPage({ page, markdown, steps, toc, children }: NativeComponentPageProps): ReactNode {
  return (
    <SitePage data-slot="native-component-page" toc={toc}>
      <DocsArticleHeader>
        <DocsArticleTitle>{page.data.title}</DocsArticleTitle>
        {page.data.description ? <DocsArticleDescription>{page.data.description}</DocsArticleDescription> : null}
        <DocsArticleActions>
          <NativeCopyPage markdown={markdown} />
          <SitePageSteps {...steps} />
        </DocsArticleActions>
      </DocsArticleHeader>
      <EngineSwitcher />
      <DocsArticleBody>{children}</DocsArticleBody>
      <SitePagePager {...steps} />
    </SitePage>
  );
}

export { NativeComponentPage };
