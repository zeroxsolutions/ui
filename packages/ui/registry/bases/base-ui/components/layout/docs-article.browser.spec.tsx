import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import {
  DocsArticle,
  DocsArticleActions,
  DocsArticleBody,
  DocsArticleCopy,
  DocsArticleDescription,
  DocsArticleHeader,
  DocsArticleTitle,
} from './docs-article';

describe('DocsArticle', () => {
  it('shows a title and a description as the heading and the lede, with no other part composed', async () => {
    await render(
      <DocsArticle>
        <DocsArticleTitle>Install</DocsArticleTitle>
        <DocsArticleDescription>Add the client to an app.</DocsArticleDescription>
      </DocsArticle>,
    );

    const article = page.getByRole('article');
    await expect.element(article.getByRole('heading', { level: 1, name: 'Install' })).toBeVisible();
    await expect.element(article.getByRole('paragraph')).toHaveTextContent('Add the client to an app.');
  });

  it('names the group of its actions, and takes the name a host gives it', async () => {
    await render(
      <DocsArticle>
        <DocsArticleHeader>
          <DocsArticleActions>
            <button type="button">Edit</button>
          </DocsArticleActions>
          <DocsArticleActions aria-label="Share">
            <button type="button">Send</button>
          </DocsArticleActions>
        </DocsArticleHeader>
      </DocsArticle>,
    );

    await expect
      .element(page.getByRole('group', { name: 'Page actions' }).getByRole('button', { name: 'Edit' }))
      .toBeVisible();
    await expect.element(page.getByRole('group', { name: 'Share' })).toBeVisible();
  });

  it('keeps the slot of each part, the copy button included', async () => {
    await render(
      <DocsArticle>
        <DocsArticleCopy value="# Install" />
        <DocsArticleBody>Body</DocsArticleBody>
      </DocsArticle>,
    );

    await expect.element(page.getByTestId('docs-article-copy')).toHaveAccessibleName('Copy page');
    await expect.element(page.getByTestId('docs-article-body')).toHaveTextContent('Body');
  });
});
