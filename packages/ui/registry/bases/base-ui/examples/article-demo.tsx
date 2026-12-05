'use client';

import { useState, type ReactNode } from 'react';

import {
  Article,
  ArticleActions,
  ArticleBody,
  ArticleCopy,
  ArticleDescription,
  ArticleFooter,
  ArticleHeader,
  ArticleTitle,
} from '@/registry/bases/base-ui/components/layout/article';
import { TextPager } from '@/registry/bases/base-ui/components/navigation/text-pager';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

const ARTICLE_DEMO_MARKDOWN = '# Install\n\nAdd the client to an app.\n\nThe client needs Node 22 or later.';

/** A page of a client library's guide, with a button that copies its Markdown and the next page at its foot. */
function ArticleDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/install' }));
  return (
    <HostProvider host={host}>
      <Article>
        <ArticleHeader>
          <ArticleTitle>Install</ArticleTitle>
          <ArticleDescription>Add the client to an app.</ArticleDescription>
          <ArticleActions>
            <ArticleCopy value={ARTICLE_DEMO_MARKDOWN} />
          </ArticleActions>
        </ArticleHeader>
        <ArticleBody>
          <p>The client needs Node 22 or later.</p>
        </ArticleBody>
        <ArticleFooter>
          <TextPager next={{ name: 'Connect', url: '/guide/connect' }} />
        </ArticleFooter>
      </Article>
    </HostProvider>
  );
}

export { ArticleDemo };
