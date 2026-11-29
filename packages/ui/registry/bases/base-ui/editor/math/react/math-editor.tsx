'use client';

import { useCallback, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { Sigma } from 'lucide-react';
import {
  CollapsibleCard,
  CollapsibleCardActions,
  CollapsibleCardHeader,
  CollapsibleCardTitle,
} from '@/registry/bases/base-ui/components/general/collapsible-card';
import { usePlayWhile, useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { useIsMobile } from '@/registry/bases/base-ui/hooks/use-mobile';
import { useToolbarKeys } from '@/registry/bases/base-ui/hooks/use-toolbar-keys';
import { CheckIcon } from '@/registry/bases/base-ui/icons/lucide/check-icon';
import { CopyIcon } from '@/registry/bases/base-ui/icons/lucide/copy-icon';
import { DownloadIcon } from '@/registry/bases/base-ui/icons/lucide/download-icon';
import { OmegaIcon } from '@/registry/bases/base-ui/icons/lucide/omega-icon';
import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/registry/bases/base-ui/ui/dropdown-menu';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/registry/bases/base-ui/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/bases/base-ui/ui/tabs';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import {
  copyLatex,
  copyMathML,
  type MathEditorProps as MathEditorCoreProps,
} from '@zeroxsolutions/editor-core/math/core/index';
import { CodeMirrorPane, type CodeMirrorPaneProps } from '../../shared/code-mirror/index';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { MathPalette, type MathPaletteProps } from './math-palette';
import { MathPreview, type MathPreviewProps } from './math-preview';

type MathEditorProps = MathEditorCoreProps & {
  /**
   * The parts a host places among its own markup: `MathEditorToolbar`, `MathEditorPalette`, `MathEditorSource` and
   * `MathEditorPreview`. Given none, the editor draws the toolbar over the source and the preview, laid out by
   * `layout`.
   */
  children?: ReactNode;
};

/** What the root hands the parts drawn inside it. */
interface MathEditorState {
  /** The LaTeX source, the host's under `value` and the editor's own otherwise. */
  source: string;
  edit(next: string): void;
  readOnly: boolean;
}

const [MathEditorProvider, useMathEditor] = createFamilyContext<MathEditorState>('MathEditor');

/**
 * The standalone LaTeX editor: a source pane beside the live formula, under a header holding the symbol palette
 * and the export menu, in the muted `CollapsibleCard` the in-document blocks also draw. It is controlled under
 * `value` and starts from `defaultValue` otherwise; under `readOnly` no part changes the source. Given no
 * children, `layout='auto'` sets the source and the formula side by side on a wide viewport and in tabs on a
 * narrow one; its parts read the source from it wherever the host places them.
 *
 * The palette appends to the source: `CodeMirrorPane` takes no caret from outside, so inserting at the caret is
 * the inline editor's, whose field is a native input.
 */
function MathEditor({
  value,
  defaultValue,
  onValueChange,
  readOnly = false,
  layout = 'auto',
  className,
  children,
}: MathEditorProps): ReactNode {
  const [internal, setInternal] = useState(defaultValue ?? '');
  const controlled = value !== undefined;
  const source = controlled ? value : internal;
  const edit = (next: string) => {
    if (readOnly) return;
    if (!controlled) setInternal(next);
    onValueChange?.(next);
  };

  const mobile = useIsMobile();
  const tabbed = layout === 'tabs' || (layout === 'auto' && mobile);

  return (
    <CollapsibleCard variant="muted" data-slot="math-editor" className={className}>
      <MathEditorProvider value={{ source, edit, readOnly }}>
        {children ?? (
          <>
            <MathEditorToolbar />
            <div data-slot="math-editor-body" className="flex h-112 min-h-0 flex-col overflow-hidden">
              {tabbed ? (
                <Tabs defaultValue="source" className="min-h-0 flex-1">
                  <TabsList className="mx-2 mt-2">
                    <TabsTrigger value="source">Source</TabsTrigger>
                    <TabsTrigger value="preview">Preview</TabsTrigger>
                  </TabsList>
                  <TabsContent value="source" className="min-h-0 flex-1">
                    <div className="h-full px-2 pb-2">
                      <MathEditorSource />
                    </div>
                  </TabsContent>
                  <TabsContent value="preview" className="min-h-0 flex-1">
                    <div className="h-full px-2 pb-2">
                      <MathEditorPreview />
                    </div>
                  </TabsContent>
                </Tabs>
              ) : (
                <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
                  <ResizablePanel defaultSize={45} minSize={20}>
                    <MathEditorSource />
                  </ResizablePanel>
                  <ResizableHandle withHandle />
                  <ResizablePanel defaultSize={55} minSize={20}>
                    <MathEditorPreview />
                  </ResizablePanel>
                </ResizablePanelGroup>
              )}
            </div>
          </>
        )}
      </MathEditorProvider>
    </CollapsibleCard>
  );
}

/**
 * The header, wherever the host places it: a toolbar named "Math" (an `aria-label` renames it) of one Tab stop,
 * the arrow keys, Home and End moving between its controls. It holds the title, then the palette and the export
 * menu, which copies the source as LaTeX or MathML and shows a check for a moment once it has. Export is disabled
 * while the source is empty.
 */
function MathEditorToolbar({
  className,
  ref,
  onFocus,
  onKeyDown,
  ...props
}: Omit<ComponentProps<'div'>, 'children'>): ReactNode {
  const { source } = useMathEditor('MathEditorToolbar');
  const toolbar = useRef<HTMLDivElement>(null);
  const { handlers } = useToolbarKeys(toolbar);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      toolbar.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );
  const exportPlay = useAnimatedIcon();
  const copyLatexPlay = useAnimatedIcon();
  const copyMathMLPlay = useAnimatedIcon();
  const [done, setDone] = useState(false);
  // The check that replaces the download plays once as the export finishes.
  usePlayWhile(exportPlay.ref, done);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const runExport = (action: () => Promise<void>) => {
    void action()
      .then(() => {
        setDone(true);
        clearTimeout(doneTimer.current);
        doneTimer.current = setTimeout(() => setDone(false), 1500);
      })
      .catch(() => {
        /* best-effort - clipboard may be denied */
      });
  };

  return (
    <CollapsibleCardHeader
      role="toolbar"
      aria-label="Math"
      data-slot="math-editor-toolbar"
      className={className}
      {...props}
      ref={attach}
      // The host's handlers run first; one that calls `preventDefault` keeps the key from the toolbar.
      onFocus={(event) => {
        onFocus?.(event);
        handlers.onFocus(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        handlers.onKeyDown(event);
      }}
    >
      <CollapsibleCardTitle>
        <Sigma className="shrink-0" />
        <span>Math</span>
      </CollapsibleCardTitle>

      <CollapsibleCardActions>
        <MathEditorPalette />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" size="sm" disabled={!source.trim()} {...exportPlay.handlers}>
                {done ? (
                  <CheckIcon ref={exportPlay.ref} aria-hidden />
                ) : (
                  <DownloadIcon ref={exportPlay.ref} aria-hidden />
                )}
                Export
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => runExport(() => copyLatex(source))} {...copyLatexPlay.handlers}>
                <CopyIcon ref={copyLatexPlay.ref} aria-hidden />
                Copy LaTeX
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => runExport(() => copyMathML(source))} {...copyMathMLPlay.handlers}>
                <CopyIcon ref={copyMathMLPlay.ref} aria-hidden />
                Copy MathML
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </CollapsibleCardActions>
    </CollapsibleCardHeader>
  );
}

type MathEditorPaletteProps = Omit<MathPaletteProps, 'onInsert' | 'trigger' | 'disabled'> & {
  /** The element that opens the palette; an "Insert" button by default. */
  trigger?: ReactElement;
};

/**
 * The symbol and template palette, wherever the host places it, appending what is picked to the source; disabled
 * while the editor is read-only. A host's
 * `trigger` keeps its own `data-slot`; the default one is `math-editor-palette`.
 */
function MathEditorPalette({ trigger, ...props }: MathEditorPaletteProps): ReactNode {
  const { source, edit, readOnly } = useMathEditor('MathEditorPalette');
  const play = useAnimatedIcon();
  return (
    <MathPalette
      {...props}
      disabled={readOnly}
      onInsert={(snippet) => edit(source + snippet)}
      trigger={
        trigger ?? (
          <Button data-slot="math-editor-palette" variant="ghost" size="sm" {...play.handlers}>
            <OmegaIcon ref={play.ref} aria-hidden />
            Insert
          </Button>
        )
      }
    />
  );
}

type MathEditorSourceProps = Omit<
  CodeMirrorPaneProps,
  'label' | 'value' | 'defaultValue' | 'onValueChange' | 'readOnly' | 'language'
> &
  Partial<Pick<CodeMirrorPaneProps, 'label'>>;

/** The LaTeX source pane, wherever the host places it, read-only with the editor. */
function MathEditorSource({
  label = 'LaTeX source',
  placeholder = 'Write LaTeX source...',
  ...props
}: MathEditorSourceProps): ReactNode {
  const { source, edit, readOnly } = useMathEditor('MathEditorSource');
  return (
    <CodeMirrorPane
      data-slot="math-editor-source"
      label={label}
      placeholder={placeholder}
      {...props}
      value={source}
      onValueChange={edit}
      readOnly={readOnly}
      language="latex"
    />
  );
}

type MathEditorPreviewProps = Omit<MathPreviewProps, 'source'>;

/** The live formula of the source, wherever the host places it. */
function MathEditorPreview({ className, ...props }: MathEditorPreviewProps): ReactNode {
  const { source } = useMathEditor('MathEditorPreview');
  return <MathPreview data-slot="math-editor-preview" className={cn('h-full', className)} {...props} source={source} />;
}

export { MathEditor, MathEditorPalette, MathEditorPreview, MathEditorSource, MathEditorToolbar };
export type { MathEditorPaletteProps, MathEditorPreviewProps, MathEditorProps, MathEditorSourceProps };
