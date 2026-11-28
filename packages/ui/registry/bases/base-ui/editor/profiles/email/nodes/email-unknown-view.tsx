import type { ReactNode } from 'react';
import type { NodeSpec, NodeViewProps } from '@zeroxsolutions/editor-core/document/core/index';
import { messagesOf } from '../kit-context';
import { emailSpec } from './block-style';

/** A stored block of a type no feature reads, kept as it came so the export writes it back unchanged. */
function EmailUnknownView({ attrs, editor }: NodeViewProps<{ block?: { type?: unknown } | null }>): ReactNode {
  const type = typeof attrs.block?.type === 'string' ? attrs.block.type : 'unknown';
  return (
    <div
      data-slot="email-unknown"
      contentEditable={false}
      className="cn-editor-block cn-field-description mb-4 border border-dashed p-3"
    >
      {messagesOf(editor).unknownBlock(type)}
    </div>
  );
}

function emailUnknownNode(): NodeSpec {
  return { ...emailSpec('emailUnknown'), render: EmailUnknownView };
}

export { emailUnknownNode };
