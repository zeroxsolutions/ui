/** A page as a loader gives it, as far as its Markdown document reads it. */
export interface MarkdownPage {
  url: string;
  data: {
    title?: string;
    // A method, so a loader's page, whose `components` are MDX's own type, is still one.
    getText(type: 'processed', options?: { components?: Record<string, unknown> }): Promise<string>;
  };
}

/** A page's Markdown document: its title and URL over `body`. */
export function pageMarkdownDocument(
  page: Pick<MarkdownPage, 'url'> & { data: { title?: string } },
  body: string,
): string {
  return `# ${page.data.title} (${page.url})\n\n${body}`;
}

/**
 * One page as Markdown: its title and URL over the Markdown fumadocs-mdx keeps of its body, with each MDX
 * component `components` names in the form it renders, such as `platformMarkdownComponents`. A component it
 * does not name stays as its JSX line.
 */
export async function pageMarkdown(page: MarkdownPage, components?: Record<string, unknown>): Promise<string> {
  return pageMarkdownDocument(page, await page.data.getText('processed', { components }));
}

/** The first of `pages` whose body previews the demo `name`, as `<ExamplePreview name>`; `undefined` where none does. */
export async function pagePreviewing<Page extends MarkdownPage>(
  pages: readonly Page[],
  name: string,
): Promise<Page | undefined> {
  const asked = `name="${name}"`;
  for (const page of pages) {
    const body = await page.data.getText('processed');
    if (body.includes('<ExamplePreview') && body.includes(asked)) return page;
  }
  return undefined;
}
