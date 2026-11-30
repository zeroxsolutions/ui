'use client';

import type { ComponentProps, ReactNode } from 'react';

import { SplitHeaderLabel } from '../../../../registry/bases/base-ui/components/layout/split-header';
import {
  GroupedSidebarSection,
  GroupedSidebarSectionContent,
  GroupedSidebarSectionLabel,
} from '../../../../registry/bases/base-ui/components/navigation/grouped-sidebar';
import {
  NavSheet,
  NavSheetContent,
  NavSheetHeader,
  NavSheetItem,
  NavSheetTitle,
  NavSheetTrigger,
} from '../../../../registry/bases/base-ui/components/navigation/nav-sheet';
import { useSitePages, useSiteSections, type SiteDocsPages } from '../../hooks/use-site-sections';

import { SiteSidebar } from './site-sidebar';
import { StylePicker } from './style-picker';

interface SiteNavSheetProps extends Omit<ComponentProps<typeof NavSheet>, 'items' | 'current' | 'children'> {
  /** The docs the app serves, listed group by group under the site's sections. */
  docs: SiteDocsPages;
}

/**
 * The site's sections and the docs' pages in a sheet, for a screen too narrow for the header's nav and the sidebar,
 * with the style picker the header hides at that width. Reads the host, a `SiteNavProvider` and the page's
 * `SidebarProvider`.
 */
function SiteNavSheet({ docs, ...props }: SiteNavSheetProps): ReactNode {
  const { platform, sections, current } = useSiteSections();
  const groups = useSitePages(docs);

  return (
    <NavSheet data-slot="site-nav-sheet" items={sections} current={current} {...props}>
      <NavSheetTrigger className="max-w-full">
        <SplitHeaderLabel>Menu</SplitHeaderLabel>
      </NavSheetTrigger>
      <NavSheetContent>
        <NavSheetHeader>
          <NavSheetTitle>Menu</NavSheetTitle>
          <div className="flex flex-wrap items-center gap-2">
            <StylePicker platform={platform} />
          </div>
        </NavSheetHeader>
        {/* The docs layout's own sidebar keeps the morph's name; this copy can be mounted at the same time,
            below the breakpoint where that sidebar is only CSS-hidden. */}
        <SiteSidebar groups={groups} activeViewTransition={false} className="min-h-0 w-full flex-1">
          <GroupedSidebarSection>
            <GroupedSidebarSectionLabel>Sections</GroupedSidebarSectionLabel>
            <GroupedSidebarSectionContent>
              {sections.map((section) => (
                <NavSheetItem key={section.url} href={section.url}>
                  {section.name}
                </NavSheetItem>
              ))}
            </GroupedSidebarSectionContent>
          </GroupedSidebarSection>
        </SiteSidebar>
      </NavSheetContent>
    </NavSheet>
  );
}

export { SiteNavSheet };
