'use client';

import type { ComponentProps, ReactNode } from 'react';

import {
  SearchDialog,
  SearchDialogContent,
  SearchDialogGroup,
  SearchDialogItem,
  SearchDialogResults,
  SearchDialogTrigger,
} from '../../../../registry/bases/base-ui/components/navigation/search-dialog';
import { useSitePages, useSiteSections } from '../../hooks/use-site-sections';
import type { DocsPageGroup } from '../../lib/docs-pages';

interface SiteSearchProps extends Omit<ComponentProps<typeof SearchDialog>, 'children'> {
  /** The docs the app serves, whose pages the search lists and filters by name. */
  docs: DocsPageGroup[];
}

/**
 * The docs search, listing the site's sections and the docs' pages above what `onSearch` finds. Reads the host and a
 * `SiteNavProvider`.
 */
function SiteSearch({ docs, onSearch, messages, ...props }: SiteSearchProps): ReactNode {
  const { sections } = useSiteSections();
  const groups = useSitePages(docs);

  return (
    <SearchDialog
      data-slot="site-search"
      onSearch={onSearch}
      messages={{ title: 'Search documentation', placeholder: 'Search documentation...', ...messages }}
      {...props}
    >
      <SearchDialogTrigger>
        {/* The button is named once; the words the width decides are what is drawn. */}
        <span className="sr-only">Search documentation</span>
        <span aria-hidden className="hidden xl:inline">
          Search documentation...
        </span>
        <span aria-hidden className="xl:hidden">
          Search...
        </span>
      </SearchDialogTrigger>
      <SearchDialogContent>
        {sections.length > 0 ? (
          <SearchDialogGroup heading="Sections">
            {sections.map((section) => (
              <SearchDialogItem
                key={section.url}
                href={section.url}
                value={`section ${section.url}`}
                keywords={[section.name]}
              >
                {section.name}
              </SearchDialogItem>
            ))}
          </SearchDialogGroup>
        ) : null}
        {groups.map((group) => (
          <SearchDialogGroup key={group.pages[0]?.url} heading={group.name}>
            {group.pages.map((page) => (
              <SearchDialogItem
                key={page.url}
                href={page.url}
                value={`page ${page.url}`}
                keywords={[page.name, group.name ?? '']}
              >
                {page.name}
              </SearchDialogItem>
            ))}
          </SearchDialogGroup>
        ))}
        <SearchDialogResults />
      </SearchDialogContent>
    </SearchDialog>
  );
}

export { SiteSearch };
