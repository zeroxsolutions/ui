'use client';

import * as React from 'react';
import { CodeIcon } from '@/registry/bases/base-ui/icons/lucide/code-icon';
import {
  CodeCard,
  CodeCardActions,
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
import { LanguageCombobox } from '@/registry/bases/base-ui/components/data-entry/language-combobox';
import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from '@/registry/bases/base-ui/ui/combobox';
import type { LanguageOption } from '@/registry/bases/base-ui/types/language-option';
import { z } from 'zod';
import {
  defineFeature,
  type EditorFeature,
  type NodeCodec,
  type NodeViewProps,
} from '@zeroxsolutions/editor-core/document/core/index';
import { CodeMirrorPane, type CodeMirrorPaneProps } from '../../../shared/code-mirror/index';
import { useBlockToolbarRequest } from '../../../native/use-block-toolbar-request';
import { CodeSettingsMenu, type CodeMirrorSettings } from './code-settings-menu';

/**
 * A fenced code block. A pure custom node (no engine extension — `standardKit`
 * disables StarterKit's `codeBlock` so this feature owns it): the code + language
 * live in attrs. The **editable** node view composes the design-system chrome —
 * the shared `CollapsibleCard` (header + collapsible body) framing the in-package
 * `CodeMirrorPane` (CodeMirror + Shiki), with a language picker, a settings menu,
 * and a copy control — so the editor owns its editing surface without a bespoke
 * shell. The **read-only** paths (the live Viewer and the export codec) render the
 * read-only `the ui registry` `CodeCard` (Shiki `<pre>` + copy). Codec is the
 * fenced ```lang block. Engine-free.
 */
const codeBlockAttrs = z.object({
  language: z.string().default('text'),
  code: z.string().default(''),
});
type CodeBlockAttrs = z.infer<typeof codeBlockAttrs>;
type PaneExtensions = NonNullable<CodeMirrorPaneProps['extensions']>;

/** Editing preferences a fresh block opens with — local view-state, never persisted. */
const DEFAULT_CODE_SETTINGS: CodeMirrorSettings = {
  tabSize: 2,
  useTabs: false,
  showLineNumbers: true,
  softWrap: false,
};

/** Languages the pane highlights as plain text (no grammar) — no Shiki language. */
const PLAIN_LANGUAGES = new Set(['', 'text', 'plaintext', 'plain', 'txt']);

/**
 * The editable surface: the shared `CollapsibleCard` framing `CodeMirrorPane`. Typing
 * writes the node's `code` attr; the `LanguageCombobox` writes `language`; the
 * settings menu drives the pane's CodeMirror compartments as local view-state
 * (tab size, tabs/spaces, line numbers, soft wrap) — never written to the document.
 */
function CodeBlockEditor({
  attrs,
  updateAttrs,
  languagePicker,
  extensions,
}: {
  attrs: CodeBlockAttrs;
  updateAttrs: (patch: Partial<CodeBlockAttrs>) => void;
  languagePicker: boolean;
  extensions?: () => PaneExtensions;
}): React.ReactNode {
  const [paneExtensions] = React.useState(() => extensions?.());
  const [settings, setSettings] = React.useState<CodeMirrorSettings>(DEFAULT_CODE_SETTINGS);
  const patchSettings = React.useCallback(
    (patch: Partial<CodeMirrorSettings>) => setSettings((prev) => ({ ...prev, ...patch })),
    [],
  );

  const { language, code } = attrs;
  const isPlain = PLAIN_LANGUAGES.has(language.toLowerCase());

  return (
    <CollapsibleCard data-slot="code-block-editor" variant="muted" data-language={language} className="group/code">
      <CollapsibleCardHeader>
        <CollapsibleCardTitle>
          {languagePicker ? (
            <LanguageCombobox
              kind="code"
              value={language || 'text'}
              onValueChange={(next) => updateAttrs({ language: next })}
            >
              <ComboboxTrigger render={<Button variant="outline" size="sm" />} aria-label="Language">
                <ComboboxValue>
                  {(option: LanguageOption | null) => (
                    <>
                      {option?.icon}
                      <span>{option?.label ?? 'Language...'}</span>
                    </>
                  )}
                </ComboboxValue>
              </ComboboxTrigger>
              <ComboboxContent className="min-w-56">
                <ComboboxInput showTrigger={false} placeholder="Language..." />
                <ComboboxEmpty>No results.</ComboboxEmpty>
                <ComboboxList>
                  {(option: LanguageOption) => (
                    <ComboboxItem key={option.value} value={option}>
                      {option.icon}
                      <span>{option.label}</span>
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </LanguageCombobox>
          ) : null}
        </CollapsibleCardTitle>
        <CollapsibleCardActions>
          <CodeSettingsMenu settings={settings} onSettingsChange={patchSettings} />
          <CopyButton value={code} label="Copy code" size="icon" />
          <CollapsibleCardTrigger />
        </CollapsibleCardActions>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <CodeMirrorPane
          label="Code"
          value={code}
          language={isPlain ? undefined : language}
          onValueChange={(next) => updateAttrs({ code: next })}
          tabSize={settings.tabSize}
          useTabs={settings.useTabs}
          showLineNumbers={settings.showLineNumbers}
          wrap={settings.softWrap}
          placeholder="Write code…"
          extensions={paneExtensions}
          className="h-64"
        />
      </CollapsibleCardContent>
    </CollapsibleCard>
  );
}

/**
 * The read-only surface: the registry `CodeCard`, with a language header when
 * the block names a real language and the floating copy when it is plain text.
 */
function CodeBlockViewer({
  code,
  language,
  className,
}: {
  code: string;
  language: string;
  className?: string;
}): React.ReactNode {
  return (
    // The card keeps its own slot, which the editor's stylesheet reads.
    <div data-slot="code-block-viewer" className={className}>
      <CodeCard code={code} language={language}>
        {PLAIN_LANGUAGES.has(language.toLowerCase()) ? (
          <CodeCardActions>
            <CodeCardCopy variant="secondary" />
          </CodeCardActions>
        ) : (
          <CollapsibleCardHeader>
            <CollapsibleCardTitle>
              <CodeCardLanguage />
            </CollapsibleCardTitle>
            <CollapsibleCardActions>
              <CodeCardCopy />
              <CollapsibleCardTrigger />
            </CollapsibleCardActions>
          </CollapsibleCardHeader>
        )}
        <CodeCardContent>
          <CodeCardCode />
        </CodeCardContent>
      </CodeCard>
    </div>
  );
}

/**
 * The block: its editor, or its viewer while the document is read-only. A press in it never reaches the engine, so
 * editing the code or picking a language leaves the document's selection where it was. Selected whole in an editor
 * whose chrome a host draws, it asks the host for its toolbar, which lays out its spaces; its settings menu stays the
 * pane's own, as no command reaches the pane's settings.
 */
function CodeBlock({
  attrs,
  updateAttrs,
  editable,
  selected,
  editor,
  getPos,
  languagePicker,
  extensions,
}: NodeViewProps<CodeBlockAttrs> & { languagePicker: boolean; extensions?: () => PaneExtensions }): React.ReactNode {
  const [root, setRoot] = React.useState<HTMLDivElement | null>(null);
  useBlockToolbarRequest(editor, {
    pos: getPos(),
    kind: 'code',
    anchor: root,
    shows: editable && selected,
    holds: selected,
  });
  return (
    <div
      ref={setRoot}
      data-slot="code-block"
      data-code-block
      contentEditable={false}
      className="my-4"
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {editable ? (
        <CodeBlockEditor
          attrs={attrs}
          updateAttrs={updateAttrs}
          languagePicker={languagePicker}
          extensions={extensions}
        />
      ) : (
        <CodeBlockViewer code={attrs.code} language={attrs.language} />
      )}
    </div>
  );
}

const escapeHtml = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const codeBlockCodec: NodeCodec<CodeBlockAttrs> = {
  node: 'codeBlock',
  toMarkdown: (node) => {
    const { language = 'text', code = '' } = node.attrs ?? {};
    const fence = language && language !== 'text' ? language : '';
    return `\`\`\`${fence}\n${code}\n\`\`\``;
  },
  toHTML: (node) => {
    const { language = 'text', code = '' } = node.attrs ?? {};
    return `<pre><code class="language-${language}">${escapeHtml(code)}</code></pre>`;
  },
  // The static Viewer reuses the read-only design-system surface, so exported code
  // carries the Shiki highlight + copy control, not a bare `<pre>`.
  toReact: (node) => {
    const { language = 'text', code = '' } = node.attrs ?? {};
    return <CodeBlockViewer code={code} language={language} className="my-4" />;
  },
  // Generic: claims every fenced code token. Register language-specialized blocks
  // (e.g. `mermaid`) BEFORE this feature so they can claim their own fences first.
  fromMarkdown: (token) =>
    token.type === 'code'
      ? {
          type: 'codeBlock',
          attrs: {
            language: String(token.lang ?? 'text'),
            code: String(token.value ?? ''),
          },
        }
      : null,
  fromHTML: (element) => {
    if (element.tagName !== 'PRE') return null;
    const codeEl = element.querySelector('code');
    const className = codeEl?.getAttribute('class') ?? '';
    const language = /language-(\S+)/.exec(className)?.[1] ?? 'text';
    return {
      type: 'codeBlock',
      attrs: { language, code: (codeEl ?? element).textContent ?? '' },
    };
  },
};

/** What a profile may narrow: whether the editable block offers a language control, and what its pane adds. */
interface CodeBlockOptions {
  /** Show the language control. When false, a block is plain `text`. Default: true. */
  languagePicker?: boolean;
  /**
   * More CodeMirror behaviour for each editable block's pane, such as a profile's variables. Called once per
   * pane, so a pane holds an instance of its own.
   */
  extensions?: () => PaneExtensions;
}

function codeBlock(options: CodeBlockOptions = {}): EditorFeature {
  const languagePicker = options.languagePicker ?? true;
  const { extensions } = options;
  const render = (props: NodeViewProps<CodeBlockAttrs>) => (
    <CodeBlock {...props} languagePicker={languagePicker} extensions={extensions} />
  );
  return defineFeature({
    id: 'code-block',
    nodes: [
      {
        name: 'codeBlock',
        group: 'block',
        atom: true,
        selectable: true,
        draggable: true,
        attrs: codeBlockAttrs,
        render,
      },
    ],
    codecs: [codeBlockCodec as NodeCodec],
    commands: {
      insertCodeBlock: {
        args: z
          .object({
            language: z.string().optional(),
            code: z.string().optional(),
          })
          .optional(),
        run: (editor, args) =>
          editor.run('insertContent', {
            content: {
              type: 'codeBlock',
              attrs: {
                language: languagePicker ? (args?.language ?? 'text') : 'text',
                code: args?.code ?? '',
              },
            },
          }),
      },
    },
    slash: [
      {
        id: 'codeBlock',
        icon: CodeIcon,
        title: 'Code block',
        description: 'Syntax-highlighted code',
        group: 'Blocks',
        keywords: ['code', 'snippet', 'pre', 'monospace'],
        command: 'insertCodeBlock',
      },
    ],
  });
}

export { codeBlock, codeBlockCodec };
export type { CodeBlockOptions };
