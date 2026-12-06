import { docs } from 'collections/server';
import { llms, loader } from 'fumadocs-core/source';

import { inEditorZone } from '@/lib/editor-nav';
import { pageMarkdown } from '@zeroxsolutions/ui/site/lib/page-markdown';
import { platformMarkdownComponents } from '@zeroxsolutions/ui/site/lib/platform-markdown';
import { registryHomepage } from '@/lib/registry';
import { withComponentsList } from '@zeroxsolutions/ui-docs-web/lib/components-list-markdown';
import { docsRoute, docsShareImageRoute } from '@zeroxsolutions/ui-docs-web/routes';

export const source = loader({
  baseUrl: docsRoute.build(),
  source: docs.toFumadocsSource(),
});

/**
 * `href`, a URL a route built, where a docs page answers it; `undefined` where the content has no page
 * there yet. Every href in the editor zone is written: the zone's pages are its own, and this app cannot read them.
 */
export function writtenDocsPage(href: string): string | undefined {
  return inEditorZone(href) || source.getPageByHref(href) ? href : undefined;
}

/** The Markdown form of the React and React Native tabs, the native install and the native demo's code. */
const markdownComponents = platformMarkdownComponents({ origin: registryHomepage });

/**
 * The docs as Markdown, for a language model: `index()` is `llms.txt`, `page()` one page, `full()` every
 * page in one file. A page is its title and URL over the Markdown fumadocs-mdx keeps of its body, with every
 * platform's tab under a bold label. A component such as `ExamplePreview` stays as its JSX line, but for the
 * components list, which is written out.
 */
export const docsLlms = llms(source, {
  renderPage: async (page) => withComponentsList(await pageMarkdown(page, markdownComponents), writtenDocsPage),
});

/** The address of a docs page's share image, which `/og/docs/[...slug]` draws at build, and its segments there. */
export function docsPageImage(page: { slugs: string[] }): { segments: string[]; url: string } {
  const segments = [...page.slugs, 'image.png'];
  return { segments, url: docsShareImageRoute.build({ slug: segments.join('/') }) };
}

/**
 * The title and URL of each docs page, split into the component pages, their index first, and the rest
 * of the docs, the introduction first: the lists the docs' 404 shows.
 */
export function docsSectionPages(): Record<'docs' | 'components', { title: string; url: string }[]> {
  const pages = [...source.getPages()].sort((a, b) => a.slugs.length - b.slugs.length);
  const entry = (page: (typeof pages)[number]) => ({ title: page.data.title, url: page.url });
  const isComponent = (page: (typeof pages)[number]) => page.slugs[0] === 'components';
  return {
    docs: pages.filter((page) => !isComponent(page)).map(entry),
    components: pages.filter(isComponent).map(entry),
  };
}
