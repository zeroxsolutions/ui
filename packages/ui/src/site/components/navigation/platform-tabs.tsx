'use client';

import type { ComponentProps, ReactNode } from 'react';

import { TabsContent, TabsList, TabsTrigger } from '../../../../registry/bases/base-ui/ui/tabs';
import { DOCS_PLATFORM_LABELS } from '../../constants/docs-platforms';
import type { DocsPlatform } from '../../types/docs-platform';
import { ChoiceTabs } from './choice-tabs';

type PlatformTabsProps = Omit<ComponentProps<typeof ChoiceTabs>, 'field' | 'family' | 'list' | 'data-slot'>;

/**
 * What a docs page says per platform, React and React Native, as tabs. Every set on the page selects the
 * reader's platform choice, read from `?platform=`, else the last choice, and a press on any of them
 * writes the URL and moves them all. A set that holds no content for the choice selects its first content
 * part, and writes nothing. Without a `PlatformTabsList` it draws one trigger per content part; a child that
 * is neither a content part nor a list throws. Every panel stays in the HTML, so a reader without script and
 * a crawler get both.
 */
function PlatformTabs(props: PlatformTabsProps): ReactNode {
  return (
    <ChoiceTabs
      field="platform"
      family="PlatformTabs"
      data-slot="platform-tabs"
      list={(platforms) => (
        <PlatformTabsList>
          {platforms.map((platform) => (
            <PlatformTabsTrigger key={platform} platform={platform as DocsPlatform} />
          ))}
        </PlatformTabsList>
      )}
      {...props}
    />
  );
}

/** The row of a set's triggers, written by hand only to give a trigger other words than its platform's name. */
function PlatformTabsList(props: Omit<ComponentProps<typeof TabsList>, 'variant'>): ReactNode {
  return <TabsList data-slot="platform-tabs-list" variant="line" {...props} />;
}

interface PlatformTabsTriggerProps extends Omit<ComponentProps<typeof TabsTrigger>, 'value'> {
  platform: DocsPlatform;
  /** The tab's name; the platform's own name when omitted. */
  children?: ReactNode;
}

/** The tab that selects `platform` in every set on the page. */
function PlatformTabsTrigger({ platform, children, ...props }: PlatformTabsTriggerProps): ReactNode {
  return (
    <TabsTrigger data-slot="platform-tabs-trigger" {...props} value={platform}>
      {children ?? DOCS_PLATFORM_LABELS[platform]}
    </TabsTrigger>
  );
}

interface PlatformTabsContentProps extends Omit<ComponentProps<typeof TabsContent>, 'value' | 'keepMounted'> {
  platform: DocsPlatform;
}

/**
 * What the page says for `platform`; it stays in the HTML while another tab is selected, and a link to a heading in
 * it opens it.
 */
function PlatformTabsContent({ platform, ...props }: PlatformTabsContentProps): ReactNode {
  return (
    <TabsContent data-slot="platform-tabs-content" data-platform={platform} {...props} value={platform} keepMounted />
  );
}

export { PlatformTabs, PlatformTabsContent, PlatformTabsList, PlatformTabsTrigger };
