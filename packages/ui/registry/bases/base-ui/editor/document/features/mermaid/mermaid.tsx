'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { EyeIcon } from '@/registry/bases/base-ui/icons/lucide/eye-icon';
import { PencilLineIcon } from '@/registry/bases/base-ui/icons/lucide/pencil-line-icon';
import { WorkflowIcon } from '@/registry/bases/base-ui/icons/lucide/workflow-icon';
import { ChromeControl } from '../../ui/chrome-control';
import {
  CodeCard,
  CodeCardCode,
  CodeCardContent,
  CodeCardCopy,
  CodeCardLanguage,
} from '@/registry/bases/base-ui/components/data-display/code-card';
import { CopyButton } from '@/registry/bases/base-ui/components/feedback/copy-button';
import {
  CollapsibleCard,
  CollapsibleCardActions,
  CollapsibleCardContent,
  CollapsibleCardHeader,
  CollapsibleCardTitle,
  CollapsibleCardTrigger,
} from '@/registry/bases/base-ui/components/general/collapsible-card';
import { codeLanguageIcon } from '@/registry/bases/base-ui/lib/language-options';
import { Card, CardContent } from '@/registry/bases/base-ui/ui/card';
import { Separator } from '@/registry/bases/base-ui/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/bases/base-ui/ui/tabs';
import { z } from 'zod';
import { defineFeature, type EditorFeature, type NodeCodec } from '@zeroxsolutions/editor-core/document/core/index';
import type { NodeViewProps } from '@zeroxsolutions/editor-core/document/core/index';
import { CodeMirrorPane } from '../../../shared/code-mirror/index';
import {
  detectDiagramType,
  DIAGRAM_TYPE_LABEL,
  DEFAULT_DIAGRAM_SOURCE,
} from '@zeroxsolutions/editor-core/mermaid/core/index';
import { MermaidPreview } from '../../../mermaid/react/mermaid-preview';
import { MermaidViewer } from '../../../mermaid/react/mermaid-viewer';

/**
 * The in-document Mermaid block. A custom **atom** node holding a text `source`;
 * the node view is a **code-block-style header** (diagram-type label on the left;
 * a View/Edit `Tabs` control with icon triggers, a copy control, and the collapse
 * chevron on the right) over the active tab's panel — the rendered diagram under
 * **View** (`MermaidPreview`, which reuses the `mermaid` surface's shared render +
 * pan/zoom), the in-package `CodeMirrorPane` under **Edit**. It composes the same
 * `CollapsibleCard` chrome the read-only `CodeCard` does — same header, same copy +
 * collapse affordances — so the two blocks read identically; only the body differs
 * (Mermaid adds the View/Edit switch and a live engine `CodeCard` has no reason to
 * carry). The read-only Viewer renders the diagram with no edit affordance. The
 * active tab is local view-state — never persisted — so `source` stays the only
 * attribute and the fenced ` ```mermaid ` codec is unchanged. Engine-free (the
 * engine loads lazily inside the surface).
 */
const mermaidAttrs = z.object({
  source: z.string().default(DEFAULT_DIAGRAM_SOURCE),
});
type MermaidAttrs = z.infer<typeof mermaidAttrs>;

// The block's type icon is the design system's full-colour Mermaid mark — the
// same `codeLanguageIcon` resolver the code card's header uses for its language
// icon, so the two headers read identically (a brand mark, not a lucide glyph).
const MermaidTypeIcon = codeLanguageIcon('mermaid');

interface MermaidBlockTabsProps extends Omit<ComponentProps<typeof Tabs>, 'defaultValue'> {
  /** The diagram's source as the tabs open: an empty one opens on Edit, any other on View. */
  source: string;
}

/** The editable block's View and Edit tabs. The tab they open on does not follow `source` after that. */
function MermaidBlockTabs({ source, ...props }: MermaidBlockTabsProps): ReactNode {
  // Base UI reports a default that changes as the source is typed.
  const [initialTab] = useState(() => (source.trim() === '' ? 'edit' : 'view'));
  return <Tabs data-slot="mermaid-block-tabs" defaultValue={initialTab} {...props} />;
}

function MermaidBlock({ attrs, updateAttrs, editable, selected }: NodeViewProps<MermaidAttrs>): ReactNode {
  const type = detectDiagramType(attrs.source);

  // Read-only Viewer: the diagram framed by the design-system Card, no header, no
  // edit affordance.
  if (!editable) {
    return (
      <Card data-slot="mermaid-block" size="sm" className="my-4" data-mermaid contentEditable={false}>
        <CardContent>
          <MermaidViewer source={attrs.source} />
        </CardContent>
      </Card>
    );
  }

  // The header + body come from the shared `CollapsibleCard` compound in its `muted`
  // variant — the same borderless muted chrome the read-only code card composes,
  // so the two blocks read identically: the diagram-type label fills the title; the
  // View/Edit tabs (the segmented control, 36px) plus the copy + collapse chevron
  // (the icon-action pair, 32px — matching the code card's copy+chevron grouping) fill
  // the actions; the panels fill the collapsible body.
  //
  // `CollapsibleCardContent` carries `keepMounted` so the collapse toggle only *hides* the
  // active panel (height→0) and never unmounts it. Without it, folding a block that
  // is showing the diagram would tear down the preview's `dangerouslySetInnerHTML`
  // SVG mid-render and React would crash on `removeChild`; keeping the node mounted
  // (Base UI just toggles `hidden`) sidesteps that entirely.
  return (
    <CollapsibleCard
      data-slot="mermaid-block"
      variant="muted"
      data-mermaid
      contentEditable={false}
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      data-selected={selected ? '' : undefined}
      className="cn-editor-selection my-4"
    >
      <MermaidBlockTabs source={attrs.source} className="contents">
        <CollapsibleCardHeader>
          <CollapsibleCardTitle>
            <MermaidTypeIcon className="shrink-0" />
            <span>{DIAGRAM_TYPE_LABEL[type]}</span>
          </CollapsibleCardTitle>
          <CollapsibleCardActions>
            <TabsList>
              <ChromeControl
                icon={EyeIcon}
                render={(control) => <TabsTrigger value="view" aria-label="View" {...control} />}
              />
              <ChromeControl
                icon={PencilLineIcon}
                render={(control) => <TabsTrigger value="edit" aria-label="Edit" {...control} />}
              />
            </TabsList>
            <CopyButton value={attrs.source} label="Copy source" size="icon" />
            <CollapsibleCardTrigger />
          </CollapsibleCardActions>
        </CollapsibleCardHeader>
        <CollapsibleCardContent keepMounted>
          <Separator />
          <TabsContent value="view">
            <MermaidPreview source={attrs.source} variant="flush" />
          </TabsContent>
          <TabsContent value="edit">
            <CodeMirrorPane
              label="Mermaid source"
              value={attrs.source}
              onValueChange={(source) => updateAttrs({ source })}
              language="mermaid"
              placeholder="Write Mermaid source…"
              className="h-64"
            />
          </TabsContent>
        </CollapsibleCardContent>
      </MermaidBlockTabs>
    </CollapsibleCard>
  );
}

/** Escape the three characters that matter for `<pre>`-embedded diagram source. */
function escapeHtml(source: string): string {
  return source.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const mermaidCodec: NodeCodec<MermaidAttrs> = {
  node: 'mermaid',
  toMarkdown: (node) => '```mermaid\n' + String(node.attrs?.source ?? '') + '\n```',
  fromMarkdown: (token) =>
    token.type === 'code' && token.lang === 'mermaid'
      ? { type: 'mermaid', attrs: { source: String(token.value ?? '') } }
      : null,
  toHTML: (node) => `<pre class="mermaid" data-mermaid>${escapeHtml(String(node.attrs?.source ?? ''))}</pre>`,
  fromHTML: (element) =>
    element.classList.contains('mermaid') || element.hasAttribute('data-mermaid')
      ? { type: 'mermaid', attrs: { source: element.textContent ?? '' } }
      : null,
  toReact: (node) => (
    // SSR-safe fallback: Mermaid needs a live DOM to produce an SVG, which the
    // static export doesn't have. Render the source through the read-only
    // design-system `CodeCard` — Shiki-highlighted and copyable, consistent with
    // every other code block — while the live node view renders the real diagram.
    <CodeCard code={String(node.attrs?.source ?? '')} language="mermaid" className="my-4">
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
  ),
};

function mermaid(): EditorFeature {
  return defineFeature({
    id: 'mermaid',
    nodes: [
      {
        name: 'mermaid',
        group: 'block',
        atom: true,
        selectable: true,
        draggable: true,
        attrs: mermaidAttrs,
        render: MermaidBlock,
      },
    ],
    codecs: [mermaidCodec as NodeCodec],
    commands: {
      insertMermaid: {
        args: z.object({ source: z.string() }).optional(),
        run: (editor, args) =>
          editor.run('insertContent', {
            // A slash insert (no args) seeds an empty diagram, so the block opens
            // ready to edit; a programmatic caller passes its own source.
            content: {
              type: 'mermaid',
              attrs: { source: args?.source ?? '' },
            },
          }),
      },
    },
    slash: [
      {
        id: 'mermaid',
        icon: WorkflowIcon,
        title: 'Mermaid',
        description: 'Diagram from text',
        group: 'Blocks',
        keywords: ['mermaid', 'diagram', 'flowchart', 'graph'],
        command: 'insertMermaid',
      },
    ],
  });
}

export { MermaidBlock, mermaid, mermaidCodec };
