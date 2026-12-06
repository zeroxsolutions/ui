'use client';

import { Suspense, type ReactNode } from 'react';

import {
  SourceCodeCard,
  SourceCodeCardActions,
  SourceCodeCardCode,
  SourceCodeCardContent,
  SourceCodeCardCopy,
  SourceCodeCardFile,
  SourceCodeCardHeader,
  SourceCodeCardLanguage,
  SourceCodeCardTitle,
} from '@zeroxsolutions/ui/site/components/data-display/source-code-card';
import { DEFAULT_COMPONENT_BASE } from '@zeroxsolutions/ui/site/constants/component-bases';
import { DEFAULT_DOCS_STYLE } from '@zeroxsolutions/ui/site/constants/docs-styles';
import { useCurrentStyle } from '@zeroxsolutions/ui/site/hooks/use-current-style';
import { registryStyle } from '@zeroxsolutions/ui/site/lib/style-choice';
import type { DocsStyle } from '@zeroxsolutions/ui/site/types/docs-style';

interface WebComponentsJsonProps {
  /** The origin the registry is served from, which the MDX components bind. */
  origin: string;
  /** The block's classes, such as its place in the page. */
  className?: string;
}

/** The `style` and `registries` a web app's `components.json` holds for this registry, its style the one the page shows. */
function WebComponentsJson(props: WebComponentsJsonProps): ReactNode {
  return (
    // Until the search params are read on the client, a statically rendered page shows the default style.
    <Suspense fallback={<WebComponentsJsonBlock {...props} style={DEFAULT_DOCS_STYLE} />}>
      <WebComponentsJsonFromUrl {...props} />
    </Suspense>
  );
}

function WebComponentsJsonFromUrl(props: WebComponentsJsonProps): ReactNode {
  return <WebComponentsJsonBlock {...props} style={useCurrentStyle()} />;
}

function WebComponentsJsonBlock({
  origin,
  style,
  className,
}: WebComponentsJsonProps & { style: DocsStyle }): ReactNode {
  const json = {
    style: registryStyle({ platform: 'web', base: DEFAULT_COMPONENT_BASE, style }),
    registries: { '@zui': `${origin}/r/styles/{style}/{name}.json` },
  };

  return (
    <SourceCodeCard
      data-slot="web-components-json"
      code={JSON.stringify(json, null, 2)}
      language="json"
      className={className}
    >
      <SourceCodeCardHeader>
        <SourceCodeCardTitle>
          <SourceCodeCardLanguage>json</SourceCodeCardLanguage>
          <SourceCodeCardFile>components.json</SourceCodeCardFile>
        </SourceCodeCardTitle>
        <SourceCodeCardActions>
          <SourceCodeCardCopy />
        </SourceCodeCardActions>
      </SourceCodeCardHeader>
      <SourceCodeCardContent>
        <SourceCodeCardCode />
      </SourceCodeCardContent>
    </SourceCodeCard>
  );
}

export { WebComponentsJson };
