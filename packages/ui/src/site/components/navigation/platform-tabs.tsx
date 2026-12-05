'use client';

import { Children, type ComponentProps, isValidElement, type ReactNode, Suspense } from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../registry/bases/base-ui/ui/tabs';
import { DEFAULT_DOCS_PLATFORM, DOCS_PLATFORM_LABELS } from '../../constants/docs-platforms';
import { usePlatformChoice } from '../../hooks/use-platform-choice';
import type { DocsPlatform } from '../../types/docs-platform';

type PlatformTabsProps = Omit<ComponentProps<typeof Tabs>, 'value' | 'defaultValue' | 'onValueChange'>;

/**
 * What a docs page says per platform, React and React Native, as tabs. Every set on the page selects the
 * reader's platform choice, read from `?platform=`, else the last choice, and a press on any of them
 * writes the URL and moves them all. A set that holds no content for the choice selects its first content
 * part, and writes nothing. Without a `PlatformTabsList` it draws one trigger per content part. Every
 * panel stays in the HTML, so a reader without script and a crawler get both.
 */
function PlatformTabs({ children, ...props }: PlatformTabsProps): ReactNode {
  // A part a server component passes reaches this client component as a lazy reference, never as the
  // function itself, so the parts are told apart by their props: a content part names its platform.
  const parts = Children.toArray(children).filter(isValidElement<Partial<PlatformTabsContentProps>>);
  const platforms = parts.flatMap((part) => (part.props.platform ? [part.props.platform] : []));
  const listed = parts.some((part) => !part.props.platform);
  const body = listed ? (
    children
  ) : (
    <>
      <PlatformTabsList>
        {platforms.map((platform) => (
          <PlatformTabsTrigger key={platform} platform={platform} />
        ))}
      </PlatformTabsList>
      {children}
    </>
  );
  const selected = (choice: DocsPlatform): DocsPlatform =>
    platforms.includes(choice) ? choice : (platforms[0] ?? choice);

  return (
    // Until the search params are read on the client, a statically rendered page shows the default.
    <Suspense
      fallback={
        <Tabs data-slot="platform-tabs" {...props} value={selected(DEFAULT_DOCS_PLATFORM)}>
          {body}
        </Tabs>
      }
    >
      <PlatformTabsFromUrl {...props} selected={selected}>
        {body}
      </PlatformTabsFromUrl>
    </Suspense>
  );
}

interface PlatformTabsFromUrlProps extends PlatformTabsProps {
  /** The tab this set selects for the page's choice. */
  selected: (choice: DocsPlatform) => DocsPlatform;
}

function PlatformTabsFromUrl({ selected, ...props }: PlatformTabsFromUrlProps): ReactNode {
  const { platform, choose } = usePlatformChoice();
  return (
    <Tabs
      data-slot="platform-tabs"
      {...props}
      value={selected(platform)}
      onValueChange={(value: DocsPlatform) => choose({ platform: value })}
    />
  );
}

function PlatformTabsList(props: Omit<ComponentProps<typeof TabsList>, 'variant'>): ReactNode {
  return <TabsList data-slot="platform-tabs-list" variant="line" {...props} />;
}

interface PlatformTabsTriggerProps extends Omit<ComponentProps<typeof TabsTrigger>, 'value'> {
  platform: DocsPlatform;
  /** The tab's name; the platform's own name when omitted. */
  children?: ReactNode;
}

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

function PlatformTabsContent({ platform, ...props }: PlatformTabsContentProps): ReactNode {
  return <TabsContent data-slot="platform-tabs-content" {...props} value={platform} keepMounted />;
}

export { PlatformTabs, PlatformTabsContent, PlatformTabsList, PlatformTabsTrigger };
