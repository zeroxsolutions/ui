'use client';

import type { ReactNode } from 'react';
import { DiagramCanvas, type DiagramCanvasProps } from './diagram-canvas';
import { useMermaidRender } from './use-mermaid-render';

type MermaidPreviewProps = Omit<DiagramCanvasProps, 'state'> & {
  /** The Mermaid source, drawn again a moment after each change. */
  source: string;
};

/**
 * The live diagram of a Mermaid source in a `DiagramCanvas`, which pans and zooms, for a host that holds only the
 * source, such as the in-document block. The canvas keeps its own `data-slot`, which a test or a screenshot waits
 * on until the diagram has drawn.
 */
function MermaidPreview({ source, ...props }: MermaidPreviewProps): ReactNode {
  const state = useMermaidRender(source);
  return (
    <div data-slot="mermaid-preview" className="contents">
      <DiagramCanvas {...props} state={state} />
    </div>
  );
}

export { MermaidPreview };
export type { MermaidPreviewProps };
