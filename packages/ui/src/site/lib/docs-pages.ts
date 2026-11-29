import type { Root } from 'fumadocs-core/page-tree';

import { nodeText } from './node-text';
import { pageNeighbours, pageTreeGroups } from './page-tree';

/** A page of the docs, as a list of them links it. */
interface DocsPageLink {
  name: string;
  url: string;
}

/** A run of pages under one name, none for pages the docs list before any. */
interface DocsPageGroup {
  name?: string;
  pages: DocsPageLink[];
}

/** The pages before and after one, in reading order; none at the docs' ends. */
interface DocsPageSteps {
  previous?: DocsPageLink;
  next?: DocsPageLink;
}

/** A fumadocs tree as the plain groups the docs' lists and search take, in tree order. */
function docsPageGroups(tree: Root): DocsPageGroup[] {
  return pageTreeGroups(tree).map(({ name, pages }) => ({
    name: nodeText(name) || undefined,
    pages: pages.map((page) => ({ name: nodeText(page.name), url: page.url })),
  }));
}

/** The pages a fumadocs tree lists around `url`. */
function docsPageSteps(tree: Root, url: string): DocsPageSteps {
  const { previous, next } = pageNeighbours(tree, url);
  return {
    previous: previous && { name: nodeText(previous.name), url: previous.url },
    next: next && { name: nodeText(next.name), url: next.url },
  };
}

export { docsPageGroups, docsPageSteps };
export type { DocsPageGroup, DocsPageLink, DocsPageSteps };
