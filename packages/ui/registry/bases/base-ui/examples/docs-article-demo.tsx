'use client';

import { useState, type ReactNode } from 'react';

import {
  DocsArticle,
  DocsArticleActions,
  DocsArticleBody,
  DocsArticleCopy,
  DocsArticleDescription,
  DocsArticleFooter,
  DocsArticleHeader,
  DocsArticleTitle,
} from '@/registry/bases/base-ui/components/layout/docs-article';
import { DocsPager } from '@/registry/bases/base-ui/components/navigation/docs-pager';
import { HostProvider } from '@/registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '@/registry/bases/base-ui/lib/memory-host';

const DOCS_ARTICLE_DEMO_MARKDOWN = '# Install\n\nAdd the client to an app.\n\nThe client needs Node 22 or later.';

/** A page of a client library's guide, with a button that copies its Markdown and the next page at its foot. */
function DocsArticleDemo(): ReactNode {
  const [host] = useState(() => createMemoryHost({ href: '/guide/install' }));
  return (
    <HostProvider host={host}>
      <DocsArticle>
        <DocsArticleHeader>
          <DocsArticleTitle>Install</DocsArticleTitle>
          <DocsArticleDescription>Add the client to an app.</DocsArticleDescription>
          <DocsArticleActions>
            <DocsArticleCopy value={DOCS_ARTICLE_DEMO_MARKDOWN} />
          </DocsArticleActions>
        </DocsArticleHeader>
        <DocsArticleBody>
          <p>The client needs Node 22 or later.</p>
        </DocsArticleBody>
        <DocsArticleFooter>
          <DocsPager next={{ name: 'Connect', url: '/guide/connect' }} />
        </DocsArticleFooter>
      </DocsArticle>
    </HostProvider>
  );
}

export { DocsArticleDemo };
