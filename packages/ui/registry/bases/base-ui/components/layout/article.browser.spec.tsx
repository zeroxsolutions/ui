import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import {
  Article,
  ArticleActions,
  ArticleBody,
  ArticleCopy,
  ArticleDescription,
  ArticleHeader,
  ArticleTitle,
} from './article';

describe('Article', () => {
  it('shows a title and a description as the heading and the lede, with no other part composed', async () => {
    await render(
      <Article>
        <ArticleTitle>Install</ArticleTitle>
        <ArticleDescription>Add the client to an app.</ArticleDescription>
      </Article>,
    );

    const article = page.getByRole('article');
    await expect.element(article.getByRole('heading', { level: 1, name: 'Install' })).toBeVisible();
    await expect.element(article.getByRole('paragraph')).toHaveTextContent('Add the client to an app.');
  });

  it('names the group of its actions, and takes the name a host gives it', async () => {
    await render(
      <Article>
        <ArticleHeader>
          <ArticleActions>
            <button type="button">Edit</button>
          </ArticleActions>
          <ArticleActions aria-label="Share">
            <button type="button">Send</button>
          </ArticleActions>
        </ArticleHeader>
      </Article>,
    );

    await expect
      .element(page.getByRole('group', { name: 'Page actions' }).getByRole('button', { name: 'Edit' }))
      .toBeVisible();
    await expect.element(page.getByRole('group', { name: 'Share' })).toBeVisible();
  });

  it('keeps the slot of each part, the copy button included', async () => {
    await render(
      <Article>
        <ArticleCopy value="# Install" />
        <ArticleBody>Body</ArticleBody>
      </Article>,
    );

    await expect.element(page.getByTestId('article-copy')).toHaveAccessibleName('Copy page');
    await expect.element(page.getByTestId('article-body')).toHaveTextContent('Body');
  });
});
