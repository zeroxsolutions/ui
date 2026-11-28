import { renderToStaticMarkup } from 'react-dom/server';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { defineFeature } from '@zeroxsolutions/editor-core/document/core/index';
import type { DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { useEditorTheme } from '../../shared/theme/editor-theme-context';
import { DocumentViewer } from './document-viewer';

const badge = defineFeature({
  id: 'badge',
  nodes: [
    {
      name: 'badge',
      group: 'block',
      atom: true,
      attrs: z.object({ label: z.string() }),
    },
  ],
  codecs: [
    {
      node: 'badge',
      toReact: (node) => <span className="badge">{String(node.attrs?.label)}</span>,
    },
  ],
});

const doc: DocJSON = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'hi' }] },
    { type: 'badge', attrs: { label: 'NEW' } },
  ],
};

function ModeLabel() {
  const { mode } = useEditorTheme();
  return <span data-mode={mode}>{mode}</span>;
}
const modeFeature = defineFeature({
  id: 'mode',
  nodes: [{ name: 'mode', group: 'block', atom: true }],
  codecs: [{ node: 'mode', toReact: () => <ModeLabel /> }],
});

describe('DocumentViewer', () => {
  it('renders JSON to HTML server-side, via feature codecs, no engine', () => {
    const html = renderToStaticMarkup(<DocumentViewer doc={doc} features={[badge]} />);
    expect(html).toContain('hi');
    expect(html).toContain('class="badge"');
    expect(html).toContain('NEW');
  });

  it('themes the document independently of any editing surface', () => {
    const modeDoc: DocJSON = { type: 'doc', content: [{ type: 'mode' }] };
    const html = renderToStaticMarkup(<DocumentViewer doc={modeDoc} features={[modeFeature]} forcedMode="dark" />);
    expect(html).toContain('data-mode="dark"');
  });
});
