'use client';

import type { ComponentProps, ReactNode } from 'react';

import {
  DocsSearch,
  DocsSearchContent,
  DocsSearchGroup,
  DocsSearchItem,
  DocsSearchResults,
  DocsSearchTrigger,
} from '../../../../registry/bases/base-ui/components/navigation/docs-search';
import { useSitePages, useSiteSections, type SiteDocsPages } from '../../hooks/use-site-sections';
import { useSiteNav } from '../../providers/site-nav-provider';

interface SiteSearchProps extends Omit<ComponentProps<typeof DocsSearch>, 'children'> {
  /** The docs the app serves, whose pages the search lists and filters by name. */
  docs: SiteDocsPages;
}

/**
 * The docs search, listing the site's sections and the docs' pages above what `onSearch` finds. The native index
 * lists each component page under the default engine, so a result opens under the engine the page is on. Reads the
 * host and a `SiteNavProvider`.
 */
function SiteSearch({ docs, onSearch, ...props }: SiteSearchProps): ReactNode {
  const nav = useSiteNav();
  const { engine, sections } = useSiteSections();
  const groups = useSitePages(docs);

  return (
    <DocsSearch
      data-slot="site-search"
      onSearch={async (query) => {
        const answer = await onSearch(query);
        const found = 'results' in answer ? answer : { results: answer };
        return {
          ...found,
          results: found.results.map((result) => ({ ...result, url: nav.withEngine(result.url, engine) })),
        };
      }}
      {...props}
    >
      <DocsSearchTrigger>
        {/* The button is named once; the words the width decides are what is drawn. */}
        <span className="sr-only">Search documentation</span>
        <span aria-hidden className="hidden xl:inline">
          Search documentation...
        </span>
        <span aria-hidden className="xl:hidden">
          Search...
        </span>
      </DocsSearchTrigger>
      <DocsSearchContent>
        {sections.length > 0 ? (
          <DocsSearchGroup heading="Sections">
            {sections.map((section) => (
              <DocsSearchItem
                key={section.url}
                href={section.url}
                value={`section ${section.url}`}
                keywords={[section.name]}
              >
                {section.name}
              </DocsSearchItem>
            ))}
          </DocsSearchGroup>
        ) : null}
        {groups.map((group) => (
          <DocsSearchGroup key={group.pages[0]?.url} heading={group.name}>
            {group.pages.map((page) => (
              <DocsSearchItem
                key={page.url}
                href={page.url}
                value={`page ${page.url}`}
                keywords={[page.name, group.name ?? '']}
              >
                {page.name}
              </DocsSearchItem>
            ))}
          </DocsSearchGroup>
        ))}
        <DocsSearchResults />
      </DocsSearchContent>
    </DocsSearch>
  );
}

export { SiteSearch };
