'use client';

import { Suspense, type ComponentProps, type ReactNode } from 'react';

import { DocsArticleCopy } from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/docs-article';
import { DEFAULT_PLATFORM_STYLE } from '@zeroxsolutions/ui/site/constants/platform-styles';
import { useCurrentStyle } from '@zeroxsolutions/ui/site/hooks/use-current-style';
import type { PlatformStyle } from '@zeroxsolutions/ui/site/types/platform';

interface NativeCopyPageProps extends Omit<ComponentProps<typeof DocsArticleCopy>, 'value'> {
  /** The page as Markdown in each native style, which the server renders as the page is built. */
  markdown: Record<PlatformStyle<'native'>, string>;
}

/** A native page's Copy page: it copies the page's Markdown in the style the page shows. */
function NativeCopyPage(props: NativeCopyPageProps): ReactNode {
  return (
    // Until the search params are read on the client, a statically rendered page shows the default style.
    <Suspense fallback={<NativeCopyPageInStyle {...props} platformStyle={DEFAULT_PLATFORM_STYLE.native} />}>
      <NativeCopyPageFromUrl {...props} />
    </Suspense>
  );
}

function NativeCopyPageFromUrl(props: NativeCopyPageProps): ReactNode {
  return <NativeCopyPageInStyle {...props} platformStyle={useCurrentStyle('native')} />;
}

function NativeCopyPageInStyle({
  markdown,
  platformStyle,
  ...props
}: NativeCopyPageProps & { platformStyle: PlatformStyle<'native'> }): ReactNode {
  return <DocsArticleCopy data-slot="native-copy-page" value={markdown[platformStyle]} {...props} />;
}

export { NativeCopyPage };
