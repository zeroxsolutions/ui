import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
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
import { docsPageSteps } from '@zeroxsolutions/ui/site/lib/docs-pages';

import { docsLlms, docsPageImage, editorPage, sidebarTree, source } from '@/lib/source';
import { mdxComponents } from '@/mdx-components';

export const revalidate = false;
export const dynamic = 'force-static';

interface EditorDocsPageProps {
  params: Promise<{ slug?: string[] }>;
}

export function generateStaticParams(): { slug: string[] }[] {
  return source.getPages().map((page) => ({ slug: page.slugs.slice(1) }));
}

export async function generateMetadata({ params }: EditorDocsPageProps): Promise<Metadata> {
  const page = editorPage((await params).slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
    openGraph: { images: docsPageImage(page).url },
  };
}

export default async function Page({ params }: EditorDocsPageProps): Promise<ReactNode> {
  const page = editorPage((await params).slug);
  if (!page) notFound();

  const { body: Body, toc } = await page.data.load();

  const steps = docsPageSteps(sidebarTree(), page.url);
  return (
    <SitePage data-slot="editor-page" toc={toc}>
      <ArticleHeader>
        <ArticleTitle>{page.data.title}</ArticleTitle>
        {page.data.description ? <ArticleDescription>{page.data.description}</ArticleDescription> : null}
        <ArticleActions>
          <ArticleCopy value={await docsLlms.page(page)} />
          <SitePageSteps {...steps} />
        </ArticleActions>
      </ArticleHeader>
      <ArticleBody>
        <Body components={mdxComponents} />
      </ArticleBody>
      <SitePagePager {...steps} />
    </SitePage>
  );
}
