'use client';

import { useCallback, useRef, useState, type ComponentProps, type ReactNode } from 'react';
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
import { ImageIcon } from '@/registry/bases/base-ui/icons/lucide/image-icon';
import { WorkflowIcon } from '@/registry/bases/base-ui/icons/lucide/workflow-icon';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/registry/bases/base-ui/ui/alert-dialog';
import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/registry/bases/base-ui/ui/combobox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/registry/bases/base-ui/ui/dropdown-menu';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/registry/bases/base-ui/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/bases/base-ui/ui/tabs';
import {
  copySvg,
  copyText,
  detectDiagramType,
  DIAGRAM_TEMPLATES,
  DIAGRAM_TYPE_LABEL,
  downloadPng,
  downloadSvg,
  type DiagramTemplate,
  type MermaidEditorProps as MermaidEditorCoreProps,
} from '@zeroxsolutions/editor-core/mermaid/core/index';
import { CodeMirrorPane, type CodeMirrorPaneProps } from '../../shared/code-mirror/index';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { DiagramCanvas, type DiagramCanvasProps } from './diagram-canvas';
import { useMermaidRender, type MermaidRenderState } from './use-mermaid-render';

type MermaidEditorProps = MermaidEditorCoreProps & {
  /**
   * The parts a host places among its own markup: `MermaidEditorToolbar`, `MermaidEditorSource` and
   * `MermaidEditorPreview`. Given none, the editor draws the toolbar over the source and the preview, laid out by
   * `layout`.
   */
  children?: ReactNode;
};

/** What the root hands the parts drawn inside it. */
interface MermaidEditorState {
  /** The Mermaid source, the host's under `value` and the editor's own otherwise. */
  source: string;
  edit(next: string): void;
  readOnly: boolean;
  /** The source drawn, which the preview shows and the export menu exports. */
  drawing: MermaidRenderState;
}

const [MermaidEditorProvider, useMermaidEditor] = createFamilyContext<MermaidEditorState>('MermaidEditor');

/** The template list as the `Combobox`'s `items`, which takes a mutable array. */
const TEMPLATE_ITEMS: DiagramTemplate[] = [...DIAGRAM_TEMPLATES];

/**
 * The standalone Mermaid editor: a source pane beside the live diagram, which pans and zooms, under a header
 * holding the diagram type and template switcher and the export menu, in the muted `CollapsibleCard` the
 * in-document blocks also draw. It is controlled under `value` and starts from `defaultValue` otherwise; under
 * `readOnly` no part changes the source. Given no children, `layout='auto'` sets the source and the diagram side
 * by side on a wide viewport and in tabs on a narrow one; its parts read the source and its drawing from it
 * wherever the host places them. The engine loads with the first render.
 */
function MermaidEditor({
  value,
  defaultValue,
  onValueChange,
  readOnly = false,
  layout = 'auto',
  className,
  children,
}: MermaidEditorProps): ReactNode {
  const [internal, setInternal] = useState(defaultValue ?? '');
  const controlled = value !== undefined;
  const source = controlled ? value : internal;
  const edit = (next: string) => {
    if (readOnly) return;
    if (!controlled) setInternal(next);
    onValueChange?.(next);
  };

  const drawing = useMermaidRender(source);
  const mobile = useIsMobile();
  const tabbed = layout === 'tabs' || (layout === 'auto' && mobile);

  return (
    <CollapsibleCard variant="muted" data-slot="mermaid-editor" className={className}>
      <MermaidEditorProvider value={{ source, edit, readOnly, drawing }}>
        {children ?? (
          <>
            <MermaidEditorToolbar />
            <div data-slot="mermaid-editor-body" className="flex h-112 min-h-0 flex-col overflow-hidden">
              {tabbed ? (
                <Tabs defaultValue="code" className="min-h-0 flex-1">
                  <TabsList className="mx-2 mt-2">
                    <TabsTrigger value="code">Code</TabsTrigger>
                    <TabsTrigger value="preview">Preview</TabsTrigger>
                  </TabsList>
                  <TabsContent value="code" className="min-h-0 flex-1">
                    <div className="h-full px-2 pb-2">
                      <MermaidEditorSource />
                    </div>
                  </TabsContent>
                  <TabsContent value="preview" className="min-h-0 flex-1">
                    <div className="h-full px-2 pb-2">
                      <MermaidEditorPreview />
                    </div>
                  </TabsContent>
                </Tabs>
              ) : (
                <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
                  <ResizablePanel defaultSize={45} minSize={20}>
                    <MermaidEditorSource />
                  </ResizablePanel>
                  <ResizableHandle withHandle />
                  <ResizablePanel defaultSize={55} minSize={20}>
                    <MermaidEditorPreview />
                  </ResizablePanel>
                </ResizablePanelGroup>
              )}
            </div>
          </>
        )}
      </MermaidEditorProvider>
    </CollapsibleCard>
  );
}

/**
 * The header, wherever the host places it: a toolbar named "Diagram" (an `aria-label` renames it) of one Tab stop,
 * the arrow keys, Home and End moving between its controls. It holds a switcher showing the source's diagram
 * type, whose templates replace the source, asking first when the source is not empty and disabled while the
 * editor is read-only; then the export menu, which copies or downloads the source, the SVG or a PNG and shows a
 * check for a moment once it has. Export is disabled until the diagram has drawn.
 */
function MermaidEditorToolbar({
  className,
  ref,
  onFocus,
  onKeyDown,
  ...props
}: Omit<ComponentProps<'div'>, 'children'>): ReactNode {
  const { source, edit, readOnly, drawing } = useMermaidEditor('MermaidEditorToolbar');
  const { svg } = drawing;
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
  const type = detectDiagramType(source);
  // A type no template draws (a journey, a timeline, a quadrant chart) still shows its label.
  const current: DiagramTemplate = TEMPLATE_ITEMS.find((template) => template.type === type) ?? {
    type,
    label: DIAGRAM_TYPE_LABEL[type],
    source: '',
  };
  const hasContent = source.trim().length > 0;
  const typePlay = useAnimatedIcon();
  const exportPlay = useAnimatedIcon();
  const copySourcePlay = useAnimatedIcon();
  const copySvgPlay = useAnimatedIcon();
  const downloadSvgPlay = useAnimatedIcon();
  const downloadPngPlay = useAnimatedIcon();
  const [pending, setPending] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // The check that replaces the download plays once as the export finishes.
  usePlayWhile(exportPlay.ref, done);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const pickTemplate = (templateSource: string) => {
    if (hasContent) setPending(templateSource);
    else edit(templateSource);
  };

  const runExport = (action: () => void | Promise<void>) => {
    void Promise.resolve(action())
      .then(() => {
        setDone(true);
        clearTimeout(doneTimer.current);
        doneTimer.current = setTimeout(() => setDone(false), 1500);
      })
      .catch(() => {
        /* best-effort - clipboard/download may be denied */
      });
  };

  return (
    <>
      <CollapsibleCardHeader
        role="toolbar"
        aria-label="Diagram"
        data-slot="mermaid-editor-toolbar"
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
          <Combobox
            disabled={readOnly}
            items={TEMPLATE_ITEMS}
            value={current}
            onValueChange={(template: DiagramTemplate | null) => {
              if (template) pickTemplate(template.source);
            }}
            itemToStringLabel={(template: DiagramTemplate) => template.label}
            isItemEqualToValue={(a: DiagramTemplate, b: DiagramTemplate) => a?.type === b?.type}
          >
            <ComboboxTrigger
              render={<Button variant="ghost" size="sm" />}
              aria-label="Diagram type"
              {...typePlay.handlers}
            >
              <WorkflowIcon ref={typePlay.ref} aria-hidden />
              <span>{current.label}</span>
            </ComboboxTrigger>
            <ComboboxContent className="min-w-56">
              <ComboboxEmpty>No templates.</ComboboxEmpty>
              <ComboboxList>
                {(template: DiagramTemplate) => (
                  <ComboboxItem key={template.type} value={template}>
                    <span>{template.label}</span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </CollapsibleCardTitle>

        <CollapsibleCardActions>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="sm" disabled={!svg} {...exportPlay.handlers}>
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
                <DropdownMenuItem onClick={() => runExport(() => copyText(source))} {...copySourcePlay.handlers}>
                  <CopyIcon ref={copySourcePlay.ref} aria-hidden />
                  Copy source
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => runExport(() => copySvg(svg))} {...copySvgPlay.handlers}>
                  <CopyIcon ref={copySvgPlay.ref} aria-hidden />
                  Copy SVG
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => runExport(() => downloadSvg(svg))} {...downloadSvgPlay.handlers}>
                  <DownloadIcon ref={downloadSvgPlay.ref} aria-hidden />
                  Download SVG
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => runExport(() => downloadPng(svg))} {...downloadPngPlay.handlers}>
                  <ImageIcon ref={downloadPngPlay.ref} aria-hidden />
                  Download PNG
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </CollapsibleCardActions>
      </CollapsibleCardHeader>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace the current diagram?</AlertDialogTitle>
            <AlertDialogDescription>
              Inserting this template will overwrite the diagram source you already have.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pending !== null) edit(pending);
                setPending(null);
              }}
            >
              Replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

type MermaidEditorSourceProps = Omit<
  CodeMirrorPaneProps,
  'label' | 'value' | 'defaultValue' | 'onValueChange' | 'readOnly' | 'language'
> &
  Partial<Pick<CodeMirrorPaneProps, 'label'>>;

/** The Mermaid source pane, wherever the host places it, read-only with the editor. */
function MermaidEditorSource({
  label = 'Mermaid source',
  placeholder = 'Write Mermaid source…',
  ...props
}: MermaidEditorSourceProps): ReactNode {
  const { source, edit, readOnly } = useMermaidEditor('MermaidEditorSource');
  return (
    <CodeMirrorPane
      data-slot="mermaid-editor-source"
      label={label}
      placeholder={placeholder}
      {...props}
      value={source}
      onValueChange={edit}
      readOnly={readOnly}
      language="mermaid"
    />
  );
}

type MermaidEditorPreviewProps = Omit<DiagramCanvasProps, 'state'>;

/**
 * The live diagram of the source, wherever the host places it: a `DiagramCanvas`, set flush by default, which
 * keeps its own `data-slot` inside this part's.
 */
function MermaidEditorPreview({ variant = 'flush', className, ...props }: MermaidEditorPreviewProps): ReactNode {
  const { drawing } = useMermaidEditor('MermaidEditorPreview');
  return (
    <div data-slot="mermaid-editor-preview" className="contents">
      <DiagramCanvas variant={variant} className={className} {...props} state={drawing} />
    </div>
  );
}

export { MermaidEditor, MermaidEditorPreview, MermaidEditorSource, MermaidEditorToolbar };
export type { MermaidEditorPreviewProps, MermaidEditorProps, MermaidEditorSourceProps };
