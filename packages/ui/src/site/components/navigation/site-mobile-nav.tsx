'use client';

import type { ComponentProps, ReactNode } from 'react';

import {
  GroupedSidebarSection,
  GroupedSidebarSectionContent,
  GroupedSidebarSectionLabel,
} from '../../../../registry/bases/base-ui/components/navigation/grouped-sidebar';
import {
  MobileNav,
  MobileNavContent,
  MobileNavHeader,
  MobileNavItem,
  MobileNavTitle,
  MobileNavTrigger,
} from '../../../../registry/bases/base-ui/components/navigation/mobile-nav';
import { useSitePages, useSiteSections, type SiteDocsPages } from '../../hooks/use-site-sections';

import { SiteLabel } from '../general/site-label';

import { SiteSidebar } from './site-sidebar';
import { StylePicker } from './style-picker';

interface SiteMobileNavProps extends Omit<ComponentProps<typeof MobileNav>, 'items' | 'current' | 'children'> {
  /** The docs the app serves, listed group by group under the site's sections. */
  docs: SiteDocsPages;
}

/**
 * The site's sections and the docs' pages in a sheet, for a screen too narrow for the header's nav and the sidebar,
 * with the style picker the header hides at that width. Reads the host, a `SiteNavProvider` and the page's
 * `SidebarProvider`.
 */
function SiteMobileNav({ docs, ...props }: SiteMobileNavProps): ReactNode {
  const { platform, sections, current } = useSiteSections();
  const groups = useSitePages(docs);

  return (
    <MobileNav data-slot="site-mobile-nav" items={sections} current={current} {...props}>
      <MobileNavTrigger className="max-w-full">
        <SiteLabel>Menu</SiteLabel>
      </MobileNavTrigger>
      <MobileNavContent>
        <MobileNavHeader>
          <MobileNavTitle>Menu</MobileNavTitle>
          <div className="flex flex-wrap items-center gap-2">
            <StylePicker platform={platform} />
          </div>
        </MobileNavHeader>
        {/* The docs layout's own sidebar keeps the morph's name; this copy can be mounted at the same time,
            below the breakpoint where that sidebar is only CSS-hidden. */}
        <SiteSidebar groups={groups} activeViewTransition={false} className="min-h-0 w-full flex-1">
          <GroupedSidebarSection>
            <GroupedSidebarSectionLabel>Sections</GroupedSidebarSectionLabel>
            <GroupedSidebarSectionContent>
              {sections.map((section) => (
                <MobileNavItem key={section.url} href={section.url}>
                  {section.name}
                </MobileNavItem>
              ))}
            </GroupedSidebarSectionContent>
          </GroupedSidebarSection>
        </SiteSidebar>
      </MobileNavContent>
    </MobileNav>
  );
}

export { SiteMobileNav };
