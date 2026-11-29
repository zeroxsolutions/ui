'use client';

import type { ReactNode } from 'react';
import {
  CodeCard,
  CodeCardCode,
  CodeCardContent,
  CodeCardCopy,
  CodeCardLanguage,
} from '@/registry/bases/base-ui/components/data-display/code-card';
import {
  CollapsibleCardActions,
  CollapsibleCardHeader,
  CollapsibleCardTitle,
  CollapsibleCardTrigger,
} from '@/registry/bases/base-ui/components/general/collapsible-card';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { useMermaidRender } from './use-mermaid-render';

interface MermaidViewerProps {
  /** The Mermaid source to render. */
  source: string;
  /** External layout only. */
  className?: string;
}

/**
 * A stored diagram, read-only, with no pan, zoom or controls. Mermaid draws only in a live DOM, so the server's
 * paint, and every paint until the diagram has drawn, shows the source in a read-only `CodeCard`, highlighted and
 * copyable; the drawing replaces it once it has drawn.
 */
function MermaidViewer({ source, className }: MermaidViewerProps): ReactNode {
  const { svg, status } = useMermaidRender(source);

  if (status === 'ok' && svg) {
    return (
      <div
        data-slot="mermaid-viewer"
        className={cn('flex justify-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-w-full', className)}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }

  return (
    <CodeCard code={source} language="mermaid" className={className}>
      <CollapsibleCardHeader>
        <CollapsibleCardTitle>
          <CodeCardLanguage />
        </CollapsibleCardTitle>
        <CollapsibleCardActions>
          <CodeCardCopy />
          <CollapsibleCardTrigger />
        </CollapsibleCardActions>
      </CollapsibleCardHeader>
      <CodeCardContent>
        <CodeCardCode />
      </CodeCardContent>
    </CodeCard>
  );
}

export { MermaidViewer };
export type { MermaidViewerProps };
