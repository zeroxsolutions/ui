'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Sigma } from 'lucide-react';
import { SigmaIcon } from '@/registry/bases/base-ui/icons/lucide/sigma-icon';
import { CheckIcon } from '@/registry/bases/base-ui/icons/lucide/check-icon';
import { EyeIcon } from '@/registry/bases/base-ui/icons/lucide/eye-icon';
import { OmegaIcon } from '@/registry/bases/base-ui/icons/lucide/omega-icon';
import { PencilLineIcon } from '@/registry/bases/base-ui/icons/lucide/pencil-line-icon';
import { RadicalIcon } from '@/registry/bases/base-ui/icons/lucide/radical-icon';
import { XIcon } from '@/registry/bases/base-ui/icons/lucide/x-icon';
import { ChromeControl } from '../../ui/chrome-control';
import { ChromeIcon, useChromeActive } from '../../ui/chrome-icon';
import katex from 'katex';
import { z } from 'zod';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { Card, CardContent } from '@/registry/bases/base-ui/ui/card';
import { CopyButton } from '@/registry/bases/base-ui/components/feedback/copy-button';
import {
  CollapsibleCard,
  CollapsibleCardActions,
  CollapsibleCardContent,
  CollapsibleCardHeader,
  CollapsibleCardTitle,
  CollapsibleCardTrigger,
} from '@/registry/bases/base-ui/components/general/collapsible-card';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/base-ui/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/bases/base-ui/ui/popover';
import { Separator } from '@/registry/bases/base-ui/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/bases/base-ui/ui/tabs';
import { defineFeature, type EditorFeature, type NodeCodec } from '@zeroxsolutions/editor-core/document/core/index';
import type { NodeViewProps } from '@zeroxsolutions/editor-core/document/core/index';
import { CodeMirrorPane } from '../../../shared/code-mirror/index';
import { MathPalette } from '../../../math/react/math-palette';
import { MathPreview } from '../../../math/react/math-preview';
import { MathViewer } from '../../../math/react/math-viewer';

/**
 * Inline + block **math**, rendered with **KaTeX**. The node contract is
 * unchanged: a single `latex` attribute and the `$...$` / `$$...$$` / `data-latex`
 * codecs round-trip exactly as before. What changed is the authoring UI, brought
 * onto the sibling blocks' pattern:
 *
 * - **Block** (`mathBlock`) composes the shared `CollapsibleCard` chrome + `Tabs` -
 *   View shows the rendered formula, Edit shows the design-system `CodeMirrorPane`
 *   (`language="latex"`) with a live preview strip and the symbol/template palette.
 *   `CollapsibleCardContent` is `keepMounted` so collapsing never tears down the render.
 * - **Inline** (`mathInline`) cannot host block chrome in the text flow, so it
 *   stays click-to-edit into a design-system `Popover` holding an `InputGroup`
 *   (input + palette/commit/cancel addons) and a one-line live preview.
 *
 * The heavy render/preview lives in the `math/` surface, reused here so the block
 * and the standalone `MathEditor` share one render path. View/edit and collapse
 * are local view state, never persisted.
 *
 * NOTE - KaTeX stylesheet: KaTeX ships `katex/dist/katex.min.css`. It is
 * **deliberately not** `import`ed here - a JS side-effect CSS import breaks the
 * library's bundling contract. The consuming app includes KaTeX's CSS via the
 * editor's `styles.css` (`@import`); we only emit the KaTeX HTML.
 */
const mathAttrs = z.object({
  latex: z.string().default(''),
});
type MathAttrs = z.infer<typeof mathAttrs>;

/**
 * The inline popover body: a compact LaTeX input with palette/commit/cancel
 * controls in an `InputGroup` addon and a one-line live preview. Enter commits,
 * Escape cancels. The palette inserts at the input caret (a template lands the
 * caret in its first hole via `caretOffset`).
 */
function MathForm({
  initialLatex,
  onCommit,
  onCancel,
}: {
  initialLatex: string;
  onCommit: (latex: string) => void;
  onCancel: () => void;
}): ReactNode {
  const inputId = useId();
  const [draft, setDraft] = useState(initialLatex);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const omega = useChromeActive();

  // Sync the caret to the DOM input after a palette insert (an imperative
  // external-system sync - the one legitimate use of an effect here).
  useEffect(() => {
    if (pendingCaret.current === null) return;
    const input = inputRef.current;
    if (input) {
      input.focus();
      input.setSelectionRange(pendingCaret.current, pendingCaret.current);
    }
    pendingCaret.current = null;
  });

  const insert = (snippet: string, caretOffset?: number) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? draft.length;
    const end = input?.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + snippet + draft.slice(end);
    pendingCaret.current = start + (caretOffset ?? snippet.length);
    setDraft(next);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onCommit(draft);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    }
  };

  return (
    <div data-slot="math-form" className="flex flex-col gap-2">
      <InputGroup>
        <label htmlFor={inputId} className="sr-only">
          Inline LaTeX
        </label>
        <InputGroupInput
          id={inputId}
          ref={inputRef}
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="LaTeX formula"
        />
        <InputGroupAddon align="inline-end">
          <MathPalette
            onInsert={insert}
            nativeButton={false}
            trigger={
              <InputGroupButton size="icon-xs" aria-label="Insert symbol" {...omega.handlers}>
                <ChromeIcon icon={OmegaIcon} active={omega.active} />
              </InputGroupButton>
            }
          />
          <ChromeControl
            icon={CheckIcon}
            render={(control) => (
              <InputGroupButton size="icon-xs" aria-label="Apply" onClick={() => onCommit(draft)} {...control} />
            )}
          />
          <ChromeControl
            icon={XIcon}
            render={(control) => (
              <InputGroupButton size="icon-xs" aria-label="Cancel" onClick={onCancel} {...control} />
            )}
          />
        </InputGroupAddon>
      </InputGroup>
      <MathPreview source={draft} displayMode={false} compact />
    </div>
  );
}

/**
 * The inline math node view. Read-only renders the real formula (no edit
 * affordance); editable is click-to-edit into a `Popover` anchored to the formula.
 */
function MathInline({ attrs, updateAttrs, editable, selected }: NodeViewProps<MathAttrs>): ReactNode {
  const [editing, setEditing] = useState(false);

  if (!editable) {
    return (
      <span data-slot="math-inline" data-math="inline" className="inline-block align-middle" contentEditable={false}>
        <MathViewer source={attrs.latex} displayMode={false} />
      </span>
    );
  }

  return (
    <Popover open={editing} onOpenChange={setEditing}>
      <PopoverTrigger
        render={<span />}
        nativeButton={false}
        data-slot="math-inline"
        data-math="inline"
        contentEditable={false}
        data-selected={selected ? '' : undefined}
        className="cn-editor-inline cn-editor-selection hover:bg-muted inline-block cursor-pointer align-middle"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {attrs.latex ? (
          <MathViewer source={attrs.latex} displayMode={false} />
        ) : (
          <span className="text-muted-foreground text-sm italic">empty formula</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <MathForm
          initialLatex={attrs.latex}
          onCommit={(latex) => {
            if (latex !== attrs.latex) updateAttrs({ latex });
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * The block math node view. Read-only is a design-system `Card` holding the real
 * formula; editable composes the shared `CollapsibleCard`/`Tabs` chrome.
 */
function MathBlock({ attrs, updateAttrs, editable, selected }: NodeViewProps<MathAttrs>): ReactNode {
  const insert = useChromeActive();
  if (!editable) {
    return (
      <Card data-slot="math-block" size="sm" className="my-4" data-math="block" contentEditable={false}>
        <CardContent>
          <MathViewer source={attrs.latex} />
        </CardContent>
      </Card>
    );
  }

  // A freshly inserted (empty) block opens on Edit; an existing formula opens as a
  // picture. The active tab is uncontrolled view-state - never written to the doc.
  const initialTab = attrs.latex.trim() === '' ? 'edit' : 'view';

  return (
    <CollapsibleCard
      data-slot="math-block"
      variant="muted"
      data-math="block"
      contentEditable={false}
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      data-selected={selected ? '' : undefined}
      className="cn-editor-selection my-4"
    >
      <Tabs defaultValue={initialTab} className="contents">
        <CollapsibleCardHeader>
          <CollapsibleCardTitle>
            <Sigma className="shrink-0" />
            <span>Math</span>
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
            <CopyButton value={attrs.latex} label="Copy source" size="icon" />
            <CollapsibleCardTrigger />
          </CollapsibleCardActions>
        </CollapsibleCardHeader>
        {/* keepMounted so collapsing only hides the active panel and never tears
            down an in-flight render. */}
        <CollapsibleCardContent keepMounted>
          <Separator />
          <TabsContent value="view">
            <div className="p-2">
              <MathPreview source={attrs.latex} />
            </div>
          </TabsContent>
          <TabsContent value="edit" className="flex flex-col">
            <div className="flex items-center justify-end px-2 pt-2">
              <MathPalette
                onInsert={(snippet) => updateAttrs({ latex: attrs.latex + snippet })}
                trigger={
                  <Button variant="ghost" size="sm" {...insert.handlers}>
                    <ChromeIcon icon={OmegaIcon} active={insert.active} />
                    Insert
                  </Button>
                }
              />
            </div>
            <CodeMirrorPane
              label="LaTeX source"
              value={attrs.latex}
              onValueChange={(latex) => updateAttrs({ latex })}
              language="latex"
              placeholder="Write LaTeX source..."
              className="h-48"
            />
            <Separator />
            <div className="p-2">
              <MathPreview source={attrs.latex} />
            </div>
          </TabsContent>
        </CollapsibleCardContent>
      </Tabs>
    </CollapsibleCard>
  );
}

/** Escape the characters that matter for text embedded in HTML element content. */
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
/** Escape a value placed inside a double-quoted HTML attribute. */
function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

const mathInlineCodec: NodeCodec<MathAttrs> = {
  node: 'mathInline',
  // `$...$` is the de-facto inline-math delimiter (TeX / remark-math dialect).
  toMarkdown: (node) => `$${String(node.attrs?.latex ?? '')}$`,
  toHTML: (node) => {
    const latex = String(node.attrs?.latex ?? '');
    // Raw latex rides in `data-latex` so `fromHTML` round-trips it exactly.
    return `<span data-math-inline data-latex="${escapeAttr(latex)}">${escapeHtml(latex)}</span>`;
  },
  fromHTML: (element) =>
    element.hasAttribute('data-math-inline')
      ? {
          type: 'mathInline',
          attrs: {
            latex: element.getAttribute('data-latex') ?? element.textContent ?? '',
          },
        }
      : null,
  toReact: (node) => {
    const latex = String(node.attrs?.latex ?? '');
    return (
      <span
        data-math-inline
        className="inline-block align-middle"
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(latex, { throwOnError: false }),
        }}
      />
    );
  },
  // Inline `$...$` parsing belongs to the inline layer we don't own, and
  // remark-math isn't installed - HTML is the lossless round-trip path, so
  // decline every Markdown token. (Two-way Markdown would need remark-math.)
  fromMarkdown: () => null,
};

const mathBlockCodec: NodeCodec<MathAttrs> = {
  node: 'mathBlock',
  // `$$ ... $$` fenced on its own lines is the display-math convention.
  toMarkdown: (node) => `$$\n${String(node.attrs?.latex ?? '')}\n$$`,
  toHTML: (node) => {
    const latex = String(node.attrs?.latex ?? '');
    return `<div data-math-block data-latex="${escapeAttr(latex)}">${escapeHtml(latex)}</div>`;
  },
  fromHTML: (element) =>
    element.hasAttribute('data-math-block')
      ? {
          type: 'mathBlock',
          attrs: {
            latex: element.getAttribute('data-latex') ?? element.textContent ?? '',
          },
        }
      : null,
  toReact: (node) => {
    const latex = String(node.attrs?.latex ?? '');
    return (
      <div
        data-math-block
        className="cn-editor-block cn-editor-formula my-4 overflow-x-auto text-center"
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(latex, {
            throwOnError: false,
            displayMode: true,
          }),
        }}
      />
    );
  },
  // remark (without remark-math) surfaces `$$...$$` as paragraph text; don't
  // mis-parse it - rely on the HTML round-trip. Two-way Markdown for math would
  // need remark-math (out of scope for this feature).
  fromMarkdown: () => null,
};

function math(): EditorFeature {
  return defineFeature({
    id: 'math',
    nodes: [
      {
        name: 'mathInline',
        group: 'inline',
        atom: true,
        selectable: true,
        attrs: mathAttrs,
        render: MathInline,
      },
      {
        name: 'mathBlock',
        group: 'block',
        atom: true,
        selectable: true,
        draggable: true,
        attrs: mathAttrs,
        render: MathBlock,
      },
    ],
    codecs: [mathInlineCodec as NodeCodec, mathBlockCodec as NodeCodec],
    commands: {
      insertMathInline: {
        args: z.object({ latex: z.string().default('') }).optional(),
        run: (editor, args) =>
          editor.run('insertContent', {
            content: {
              type: 'mathInline',
              attrs: { latex: args?.latex ?? '' },
            },
          }),
      },
      insertMathBlock: {
        args: z.object({ latex: z.string().default('') }).optional(),
        run: (editor, args) =>
          editor.run('insertContent', {
            content: {
              type: 'mathBlock',
              attrs: { latex: args?.latex ?? '' },
            },
          }),
      },
    },
    slash: [
      {
        id: 'math-block',
        icon: SigmaIcon,
        title: 'Math block',
        description: 'Display equation (KaTeX)',
        group: 'Blocks',
        keywords: ['math', 'latex', 'katex', 'equation', 'formula'],
        command: 'insertMathBlock',
      },
      {
        id: 'math-inline',
        icon: RadicalIcon,
        title: 'Inline math',
        description: 'Inline formula (KaTeX)',
        group: 'Inline',
        keywords: ['math', 'latex', 'katex', 'inline', 'formula'],
        command: 'insertMathInline',
      },
    ],
  });
}

export { MathBlock, MathInline, math };
