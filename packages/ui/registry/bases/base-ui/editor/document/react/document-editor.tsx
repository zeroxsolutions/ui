'use client';

import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { EditorContent } from '@tiptap/react';
import {
  GripVerticalIcon,
  type GripVerticalIconHandle,
} from '@/registry/bases/base-ui/icons/lucide/grip-vertical-icon';
import { PlusIcon, type PlusIconHandle } from '@/registry/bases/base-ui/icons/lucide/plus-icon';
import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/registry/bases/base-ui/ui/dropdown-menu';
import { TooltipTrigger } from '@/registry/bases/base-ui/ui/tooltip';
import { EditorTooltip, EditorTooltipContent, EditorTooltipProvider } from '../ui/editor-tooltip';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { createDocumentEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type {
  BlockMenuItem,
  BubbleItem,
  Delta,
  DocJSON,
  EditorFeature,
  IEditor,
  SlashItem,
} from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions, type UiContributions } from '@zeroxsolutions/editor-core/document/ui/index';
import { ChromeHostProvider, useChromeHost } from '../../native/chrome-host';
import { pickedBlockOf } from '../../native/request-rect';
import { attachTouchDrag } from '../../native/touch-drag';
import { openBlockMenuRequest } from '../../native/snapshot/block-menu';
import type { ChromeSource } from '../../native/chrome-source';
import type { ChromeRequest, EditorChrome } from '../../native/protocol';
import { useSlashRequests } from '../../native/use-slash-requests';
import { attachRef } from '../../shared/attach-ref';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { createNodeViewRenderer } from '../node-view-adapter';
import { BubbleMenu, type BubbleMenuProps } from '../ui/bubble-menu';
import { ChromeControl } from '../ui/chrome-control';
import { EditorToolbar, type EditorToolbarProps } from '../ui/editor-toolbar';
import { SlashMenu, type SlashMenuProps } from '../ui/slash-menu';
import { documentContentVariants } from './document-content';

/** The elements `DocumentEditorContent` draws, which the block menu opens from. */
interface DocumentEditorSurface {
  /** The content's own element, `[data-editor="document"]`. */
  content: HTMLElement;
  /** The grip the drag extension draws beside the block under the pointer, once it has drawn one. */
  handle: HTMLElement | null;
}

/** What the root hands the parts drawn inside it. */
interface DocumentEditorState {
  /** The facade, null until the editor is built and again once it is torn down. */
  editor: IEditor | null;
  /** The engine's own instance, which only `EditorContent` reads, so no engine type crosses into a part's props. */
  engine: unknown;
  chrome: EditorChrome;
  /** The features' toolbar, bubble, slash and block menu items, read once as the editor is built. */
  contributions: UiContributions;
  gripLabel: string;
  blockMenuLabel: string;
  /** The root's element, the selection the bubble menu answers is held to. */
  root: HTMLDivElement | null;
  surface: DocumentEditorSurface | null;
  setSurface(surface: DocumentEditorSurface | null): void;
  /** Opens the web block menu on the block beside the grip a click landed on; null while no block menu offers items. */
  gripMenu: RefObject<((click: MouseEvent) => void) | null>;
}

const [DocumentEditorProvider, useDocumentEditor] = createFamilyContext<DocumentEditorState>('DocumentEditor');

type DocumentEditorProps = Omit<ComponentProps<'div'>, 'content' | 'onChange'> & {
  /** Read once as the editor is built: a change needs a remount, through a React `key`. */
  features?: EditorFeature[];
  /** The document the editor opens with, read once as it is built. */
  content?: DocJSON;
  /** Whether typing changes the document. Default: true. */
  editable?: boolean;
  /** Called once with the facade when the editor is ready. */
  onReady?(editor: IEditor): void;
  /** Called with each step-sized delta as the document changes. */
  onChange?(delta: Delta): void;
  /** The block menu's accessible name, in the host's words. Default: `Block actions`. */
  blockMenuLabel?: string;
  /** The accessible name of the grip beside a block, which drags it and opens its menu. Default: `Block handle`. */
  gripLabel?: string;
  /** The editable surface's accessible name, as a field's label names it. Unnamed when absent. */
  label?: string;
  /**
   * Who draws the chrome: the editor (`'web'`, the default), or a host (`'host'`), which `onChromeRequest` asks
   * instead, and where every chrome part and the "+" beside a block draw nothing. Read once: a change needs a remount.
   */
  chrome?: EditorChrome;
  /** Called with `chrome: 'host'` where the editor asks the host to open or close a panel, such as the slash menu. */
  onChromeRequest?(request: ChromeRequest): void;
  /** Called once with `chrome: 'host'` as the editor is ready, with what its menus offer, which a host's chrome reads. */
  onChromeSource?(source: ChromeSource): void;
  /**
   * The parts a host places: `DocumentEditorContent`, `DocumentEditorToolbar`, `DocumentEditorBubbleMenu`,
   * `DocumentEditorSlashMenu` and `DocumentEditorBlockMenu`, among its own markup. Given none, the editor draws its
   * content and its block menu.
   */
  children?: ReactNode;
};

/**
 * The Document Editor: it builds the engine-backed editor on mount and tears it down on unmount, handing its parts the
 * `IEditor` facade and the features' contributed items, and its callers only the facade (`onReady`). The engine
 * lives in this module's graph; the static `DocumentViewer` imports none of it.
 */
function DocumentEditor({
  features,
  content,
  editable = true,
  onReady,
  onChange,
  blockMenuLabel = 'Block actions',
  gripLabel = 'Block handle',
  label,
  chrome = 'web',
  onChromeRequest,
  onChromeSource,
  children,
  ref,
  ...props
}: DocumentEditorProps): ReactNode {
  const [engine, setEngine] = useState<unknown>(null);
  const [editor, setEditor] = useState<IEditor | null>(null);
  const callbacks = useRef({ onReady, onChange, onChromeSource });
  callbacks.current = { onReady, onChange, onChromeSource };
  // The features are read once, as the build below reads them, so their items are too.
  const [contributions] = useState(() => collectUiContributions(features ?? []));
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [surface, setSurface] = useState<DocumentEditorSurface | null>(null);
  const attach = useCallback((element: HTMLDivElement | null) => attachRef(setRoot, ref)(element), [ref]);

  // Built once on mount; a change of `features` or `content` needs a remount. `editable` is set below.
  useEffect(() => {
    const built = createDocumentEditor({
      features,
      content,
      editable,
      nodeViewRenderer: createNodeViewRenderer(),
      // A detached holder: `EditorContent` adopts the view's DOM and creates the node views once its portal host exists.
      element: document.createElement('div'),
      onEngine: (raw) => setEngine(raw),
      onChange: (delta) => callbacks.current.onChange?.(delta),
    });
    setEditor(built);
    callbacks.current.onReady?.(built);
    return () => {
      built.destroy();
      setEditor(null);
      setEngine(null);
    };
  }, []);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    const text = (engine as { view?: { dom?: HTMLElement } } | null)?.view?.dom;
    if (!text || label === undefined) return;
    text.setAttribute('aria-label', label);
    return () => text.removeAttribute('aria-label');
  }, [engine, label]);

  // A profile editor passes `chrome` with no `onChromeRequest` and asks in its own words, so only one of them asks.
  useSlashRequests(chrome === 'host' && onChromeRequest ? editor : null, onChromeRequest, 'Type to search');

  useEffect(() => {
    if (!editor || chrome !== 'host') return;
    callbacks.current.onChromeSource?.({
      slash: () => contributions.slash,
      blockMenu: () => contributions.blockMenu,
      variables: () => [],
      value: () => null,
      problems: () => [],
    });
  }, [editor, chrome, contributions]);

  // A profile editor's node views reach the host it was given, through the provider it draws this editor inside.
  const host = useChromeHost();
  const request = onChromeRequest ?? host.request;
  const gripMenu = useRef<((click: MouseEvent) => void) | null>(null);

  return (
    <div data-slot="document-editor" {...props} ref={attach}>
      <DocumentEditorProvider
        value={{
          editor,
          engine,
          chrome,
          contributions,
          gripLabel,
          blockMenuLabel,
          root,
          surface,
          setSurface,
          gripMenu,
        }}
      >
        <ChromeHostProvider chrome={chrome} request={request}>
          {children ?? (
            <>
              <DocumentEditorContent />
              <DocumentEditorBlockMenu />
            </>
          )}
        </ChromeHostProvider>
      </DocumentEditorProvider>
    </div>
  );
}

/** A press on the grip that moves less than this is a click that opens the block menu; more is a drag. */
const GRIP_CLICK_SLOP_PX = 4;

/** How far right of the pointer, before its own width, the drag extension looks for the block to put the grip beside:
 *  a literal in the extension, which editor-core's `DRAG_HANDLE_OFFSET_PX` also holds. */
const GRIP_LOOK_AHEAD_PX = 50;

/** The engine's extensions, read for the drag extension's configured width. */
interface EngineExtensions {
  extensions: { name: string; options?: { dragHandleWidth?: unknown } }[];
}

/**
 * The editable text, with the grip the drag extension draws beside the block under the pointer, and, while the
 * editor draws its own chrome, the "+" that inserts a block below it. A click on the grip opens the block menu, which
 * a host drawing the chrome is asked for.
 */
function DocumentEditorContent({ className, ref, ...props }: Omit<ComponentProps<'div'>, 'children'>): ReactNode {
  const { editor, engine, chrome, contributions, gripLabel, setSurface, gripMenu } =
    useDocumentEditor('DocumentEditorContent');
  const { request } = useChromeHost();
  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);
  const attach = useCallback((element: HTMLDivElement | null) => attachRef(setRootEl, ref)(element), [ref]);

  // The drag handle the extension injects is a bare `<div>`, not a React node, so the grip icon is portaled into it;
  // a CSS pseudo-element glyph would not be the design-system icon.
  const [handleEl, setHandleEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!rootEl) return;
    const found = () => {
      const el = rootEl.querySelector<HTMLElement>('.drag-handle');
      if (el) setHandleEl(el);
      return !!el;
    };
    if (found()) return;
    // The extension may inject the handle after mount.
    const observer = new MutationObserver(() => {
      if (found()) observer.disconnect();
    });
    observer.observe(rootEl, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      setHandleEl(null);
    };
  }, [rootEl]);

  useEffect(() => {
    setSurface(rootEl && { content: rootEl, handle: handleEl });
    return () => setSurface(null);
  }, [rootEl, handleEl, setSurface]);

  // The grip is portaled into a span of our own inside `.drag-handle`, never into the handle itself: the extension
  // removes the handle on `editor.destroy()`, and React's portal teardown racing that removal throws
  // `removeChild: not a child of this node` on unmount. `display: contents` keeps the span out of the layout.
  const [gripHost, setGripHost] = useState<HTMLElement | null>(null);
  const gripRef = useRef<GripVerticalIconHandle>(null);
  const plusRef = useRef<PlusIconHandle>(null);
  // The handle is the extension's own node and takes no focus, so only the pointer reaches the grip, through listeners.
  useEffect(() => {
    if (!handleEl) return;
    const start = () => gripRef.current?.startAnimation();
    const stop = () => gripRef.current?.stopAnimation();
    handleEl.addEventListener('pointerenter', start);
    handleEl.addEventListener('pointerleave', stop);
    return () => {
      handleEl.removeEventListener('pointerenter', start);
      handleEl.removeEventListener('pointerleave', stop);
    };
  }, [handleEl]);

  // The handle is the extension's own node, so it is named here, as a button.
  useEffect(() => {
    if (!handleEl) return;
    handleEl.dataset.slot = 'document-editor-grip';
    handleEl.setAttribute('role', 'button');
    handleEl.setAttribute('aria-label', gripLabel);
  }, [handleEl, gripLabel]);

  // A host has no web block menu to open, so the content picks the block and asks the host for the menu itself.
  const hostMenu = chrome === 'host' && request !== undefined && contributions.blockMenu.length > 0;
  useEffect(() => {
    if (!handleEl || !editor) return;
    let down: { x: number; y: number } | null = null;
    const onPress = (event: PointerEvent) => {
      down = { x: event.clientX, y: event.clientY };
    };
    const onClick = (event: MouseEvent) => {
      const from = down;
      down = null;
      const moved = from ? Math.hypot(event.clientX - from.x, event.clientY - from.y) : 0;
      if (moved >= GRIP_CLICK_SLOP_PX || !editor.isEditable()) return;
      if (!hostMenu) {
        gripMenu.current?.(event);
        return;
      }
      const { x, y, width, height } = handleEl.getBoundingClientRect();
      if (!editor.run('selectBlockAt', { y: event.clientY, x: event.clientX, grip: true })) return;
      const pos = pickedBlockOf(editor);
      if (pos === null) return;
      openBlockMenuRequest(editor);
      request?.({ type: 'block-menu', pos, rect: { x, y, width, height } });
    };
    handleEl.addEventListener('pointerdown', onPress);
    handleEl.addEventListener('click', onClick);
    return () => {
      handleEl.removeEventListener('pointerdown', onPress);
      handleEl.removeEventListener('click', onClick);
    };
  }, [handleEl, editor, hostMenu, request, gripMenu]);

  // The extension's `dragstart` listener was added when the editor was built, so `dragBlockAt` runs after it
  // and replaces what it dragged with the block the grip's menu acts on.
  useEffect(() => {
    if (!handleEl || !editor) return;
    const onDragStart = (event: DragEvent) => {
      if (!event.dataTransfer) return;
      editor.run('dragBlockAt', { y: event.clientY, x: event.clientX, data: event.dataTransfer });
    };
    const onDragEnd = () => editor.run('endBlockDrag');
    handleEl.addEventListener('dragstart', onDragStart);
    handleEl.addEventListener('dragend', onDragEnd);
    return () => {
      handleEl.removeEventListener('dragstart', onDragStart);
      handleEl.removeEventListener('dragend', onDragEnd);
    };
  }, [handleEl, editor]);

  useEffect(() => {
    if (!handleEl) {
      setGripHost(null);
      return;
    }
    const host = document.createElement('span');
    host.style.display = 'contents';
    handleEl.appendChild(host);
    setGripHost(host);
    return () => {
      setGripHost(null);
      host.remove();
    };
  }, [handleEl]);

  // The "+" affordance sits just left of the drag handle and shadows its
  // position: the extension moves the handle (inline `style.left/top`) and
  // toggles its `.hide` class as the pointer crosses blocks, so mirror those
  // mutations onto the button. Clicking it inserts a new block below the hovered
  // one and opens the slash menu there (`insertBlockAt` types the `/`), the
  // Notion "+" behavior.
  const [plus, setPlus] = useState<{
    top: number;
    left: number;
    hidden: boolean;
  } | null>(null);
  useEffect(() => {
    if (!handleEl) {
      setPlus(null);
      return;
    }
    const sync = () => {
      const rect = handleEl.getBoundingClientRect();
      const hidden = handleEl.classList.contains('hide') || getComputedStyle(handleEl).display === 'none';
      // The extension hides the grip at opacity 0, which leaves it in the accessibility tree.
      if (hidden) handleEl.setAttribute('aria-hidden', 'true');
      else handleEl.removeAttribute('aria-hidden');
      setPlus({ top: rect.top, left: rect.left, hidden });
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(handleEl, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    return () => observer.disconnect();
  }, [handleEl]);

  // The "+" is portaled into a wrapper we create, for the reason the grip's is: React removes it from
  // our node, never from the editor root, whose children the editor's own teardown removes first.
  const [plusHost, setPlusHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!rootEl) return;
    const host = document.createElement('span');
    host.style.display = 'contents';
    rootEl.appendChild(host);
    setPlusHost(host);
    return () => {
      setPlusHost(null);
      host.remove();
    };
  }, [rootEl]);

  // The extension hides its handle, and so the "+", whenever the pointer leaves the editor for anything
  // that is not the handle node itself. That includes the "+" a pointer is crossing to and the grip we
  // render inside the handle, so a pointer landing on the grip would hide the handle under it and show it
  // again on the next move. Keep that mouseout from reaching the extension, in the capture phase, while
  // it lands on either.
  useEffect(() => {
    if (!rootEl) return;
    const keepHandle = (event: MouseEvent) => {
      const to = event.relatedTarget;
      if (to instanceof Element && to.closest('[data-editor-add], .drag-handle')) event.stopPropagation();
    };
    rootEl.addEventListener('mouseout', keepHandle, true);
    return () => rootEl.removeEventListener('mouseout', keepHandle, true);
  }, [rootEl]);

  // The extension places the grip beside the block 50px past the pointer, so over a block's own handle (a
  // columns divider, a resize handle, a table border) it shows the grip of the block beyond, which can sit on
  // that handle and take its press. Its listener is on the editor's content, inside the root, so this one runs
  // after it on each move and hides the grip again.
  useEffect(() => {
    if (!rootEl || !handleEl) return;
    const overHandle = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest?.('[data-block-handle]')) handleEl.classList.add('hide');
    };
    rootEl.addEventListener('mousemove', overHandle);
    return () => rootEl.removeEventListener('mousemove', overHandle);
  }, [rootEl, handleEl]);

  // The extension places the grip from `mousemove` alone, looking `GRIP_LOOK_AHEAD_PX` plus its width right of the
  // pointer. A tap's own `mousemove`, which not every browser raises, would look past the block under the finger and
  // hide the grip, as its `mouseout` from wherever a mouse last rested would, so both are kept from the extension, and
  // the tap places the grip beside that block instead.
  useEffect(() => {
    const built = engine as { view?: { dom?: HTMLElement }; extensionManager?: EngineExtensions } | null;
    const text = built?.view?.dom;
    if (!text || !rootEl || !handleEl) return;
    // The extension's options always carry a width, its default when a feature configures none.
    const width = built?.extensionManager?.extensions.find(({ name }) => name === 'globalDragHandle')?.options
      ?.dragHandleWidth;
    const reach = GRIP_LOOK_AHEAD_PX + Number(width ?? 0);
    let touching = false;
    let placing = false;
    const onPointer = (event: PointerEvent) => {
      touching = event.pointerType === 'touch';
    };
    const keepTapMouse = (event: MouseEvent) => {
      if (touching && !placing) event.stopPropagation();
    };
    const onTap = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      placing = true;
      text.dispatchEvent(
        new MouseEvent('mousemove', { bubbles: true, clientX: event.clientX - reach, clientY: event.clientY }),
      );
      placing = false;
    };
    rootEl.addEventListener('pointerdown', onPointer, true);
    rootEl.addEventListener('pointermove', onPointer, true);
    rootEl.addEventListener('mousemove', keepTapMouse, true);
    rootEl.addEventListener('mouseout', keepTapMouse, true);
    text.addEventListener('pointerup', onTap);
    return () => {
      rootEl.removeEventListener('pointerdown', onPointer, true);
      rootEl.removeEventListener('pointermove', onPointer, true);
      rootEl.removeEventListener('mousemove', keepTapMouse, true);
      rootEl.removeEventListener('mouseout', keepTapMouse, true);
      text.removeEventListener('pointerup', onTap);
    };
  }, [engine, rootEl, handleEl]);

  // Touch raises no HTML5 drag, so a long press of the grip moves its block.
  useEffect(() => {
    const text = (engine as { view?: { dom?: HTMLElement } } | null)?.view?.dom;
    if (!text || !rootEl || !handleEl || !editor) return;
    return attachTouchDrag({ grip: handleEl, content: rootEl, text, editor });
  }, [engine, rootEl, handleEl, editor]);

  // The handle is a sibling of `.ProseMirror`, so its drag never bubbles through it and the extension's own
  // `.dragging` class is never set; the attribute the stylesheet greys the document out by is set here instead.
  useEffect(() => {
    if (!rootEl) return;
    // Only a drag off this editor's own handle starts it: a text drag or a node view's own drag has no matching
    // handle `dragend`, so the grey would stay after release. The end is heard on `document`, which still hears it
    // when the handle moved during the drag.
    const start = (event: DragEvent) => {
      const handle = (event.target as HTMLElement | null)?.closest?.('.drag-handle');
      if (handle && rootEl.contains(handle)) rootEl.setAttribute('data-dragging', '');
    };
    const end = () => rootEl.removeAttribute('data-dragging');
    document.addEventListener('dragstart', start);
    document.addEventListener('dragend', end);
    document.addEventListener('drop', end);
    return () => {
      document.removeEventListener('dragstart', start);
      document.removeEventListener('dragend', end);
      document.removeEventListener('drop', end);
      rootEl.removeAttribute('data-dragging');
    };
  }, [rootEl]);

  return (
    <>
      {/* Around the blocks' own controls, which the editor draws as its content's children. */}
      <EditorTooltipProvider>
        <EditorContent
          editor={engine as never}
          data-editor="document"
          data-slot="document-editor-content"
          className={cn(documentContentVariants({ live: true }), className)}
          {...props}
          ref={attach}
        />
      </EditorTooltipProvider>
      {gripHost &&
        createPortal(
          <span className="cn-button cn-button-variant-ghost cn-button-size-icon-sm flex size-full items-center justify-center">
            <GripVerticalIcon ref={gripRef} size={16} aria-hidden />
          </span>,
          gripHost,
        )}
      {chrome === 'web' &&
        plusHost &&
        plus &&
        !plus.hidden &&
        createPortal(
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Insert block below"
            draggable={false}
            data-editor-add
            onPointerEnter={() => plusRef.current?.startAnimation()}
            onPointerLeave={() => plusRef.current?.stopAnimation()}
            onFocus={() => plusRef.current?.startAnimation()}
            onBlur={() => plusRef.current?.stopAnimation()}
            // Keep the editor focused (so `insertBlockAt` has a live selection to
            // work from) and don't let the press bubble into a handle drag.
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
            onClick={() => {
              const rect = handleEl?.getBoundingClientRect();
              if (rect) {
                editor?.run('insertBlockAt', {
                  y: rect.top + rect.height / 2,
                });
              }
            }}
            // The gutter beside the grip is laid out for this size, whatever size the style draws. It sits on
            // the text surface, whose cursor is the I-beam, so it names its own cursor as the grip names grab. A
            // finger gets no "+": its 24px is under the 44pt touch target the content keeps.
            className="cn-editor-control-muted fixed z-40 size-6 cursor-pointer opacity-55 hover:opacity-100 pointer-coarse:hidden"
            style={{ top: plus.top, left: plus.left - 22 }}
          >
            <PlusIcon ref={plusRef} size={16} aria-hidden />
          </Button>,
          plusHost,
        )}
    </>
  );
}

type DocumentEditorToolbarProps = Omit<EditorToolbarProps, 'editor'>;

/**
 * The editor's formatting toolbar, wherever the host places it: `EditorToolbar` on this editor, drawing the
 * features' toolbar items unless given `items` or children. It draws nothing until the editor is ready, or while a
 * host draws the chrome.
 */
function DocumentEditorToolbar({ items, ...props }: DocumentEditorToolbarProps): ReactNode {
  const { editor, chrome, contributions } = useDocumentEditor('DocumentEditorToolbar');
  if (chrome === 'host' || !editor) return null;
  return (
    <EditorToolbar
      data-slot="document-editor-toolbar"
      {...props}
      editor={editor}
      items={items ?? contributions.toolbar}
    />
  );
}

type DocumentEditorBubbleMenuProps = Omit<BubbleMenuProps, 'editor' | 'items'> & {
  /** What the bubble draws in place of the features' bubble items. */
  items?: BubbleItem[];
};

/**
 * The formatting bar over a text selection in this editor: `BubbleMenu` drawing the features' bubble items, for a
 * selection inside the root unless given another `container`. It draws nothing while a host draws the chrome.
 */
function DocumentEditorBubbleMenu({ items, container, ...props }: DocumentEditorBubbleMenuProps): ReactNode {
  const { editor, chrome, contributions, root } = useDocumentEditor('DocumentEditorBubbleMenu');
  if (chrome === 'host' || !editor) return null;
  return (
    <BubbleMenu
      data-slot="document-editor-bubble-menu"
      {...props}
      editor={editor}
      items={items ?? contributions.bubble}
      container={container ?? root}
    />
  );
}

type DocumentEditorSlashMenuProps = Omit<SlashMenuProps, 'editor' | 'items'> & {
  /** What the menu offers in place of the features' slash items. */
  items?: SlashItem[];
};

/**
 * The `/` insert menu at the caret in this editor: `SlashMenu` offering the features' slash items. It draws nothing
 * while a host draws the chrome, which `onChromeRequest` then asks to draw its own.
 */
function DocumentEditorSlashMenu({ items, ...props }: DocumentEditorSlashMenuProps): ReactNode {
  const { editor, chrome, contributions } = useDocumentEditor('DocumentEditorSlashMenu');
  if (chrome === 'host' || !editor) return null;
  return (
    <SlashMenu data-slot="document-editor-slash-menu" {...props} editor={editor} items={items ?? contributions.slash} />
  );
}

/** An item that cannot run is dimmed and names why in a tooltip, which a disabled row cannot raise itself. */
function DocumentEditorBlockMenuReason({
  reason,
  children,
}: {
  reason: string | null;
  children: ReactNode;
}): ReactNode {
  if (reason === null) return children;
  return (
    <EditorTooltip>
      <TooltipTrigger render={<span data-slot="document-editor-block-menu-reason" className="block" />}>
        {children}
      </TooltipTrigger>
      <EditorTooltipContent side="left">{reason}</EditorTooltipContent>
    </EditorTooltip>
  );
}

/** Items sharing a `group`, rendered as one labelled submenu whose checked radio is the item that is `active`. */
function DocumentEditorBlockMenuGroup({
  editor,
  label,
  items,
  run,
}: {
  editor: IEditor;
  label: string;
  items: BlockMenuItem[];
  run(item: BlockMenuItem): void;
}): ReactNode {
  const current = items.find((item) => item.active?.(editor));
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>{label}</DropdownMenuSubTrigger>
      <DropdownMenuSubContent data-slot="document-editor-block-menu-group" aria-label={label} className="w-44">
        <DropdownMenuRadioGroup
          value={current?.id ?? ''}
          onValueChange={(id: string) => {
            const item = items.find((candidate) => candidate.id === id);
            if (item) run(item);
          }}
        >
          {items.map((item) => {
            const reason = item.disabledReason?.(editor) ?? null;
            return (
              <DocumentEditorBlockMenuReason key={item.id} reason={reason}>
                <DropdownMenuRadioItem
                  value={item.id}
                  disabled={reason !== null || !editor.can(item.command, item.args)}
                  closeOnClick
                >
                  {item.title}
                </DropdownMenuRadioItem>
              </DocumentEditorBlockMenuReason>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

/** Where the block menu opens: the grip's rectangle in the viewport, kept while the grip hides. */
interface DocumentEditorBlockMenuAnchor {
  top: number;
  left: number;
  width: number;
  height: number;
}

type DocumentEditorBlockMenuProps = Omit<ComponentProps<typeof DropdownMenuContent>, 'children'> & {
  /** What the menu offers in place of the features' block menu items. */
  items?: BlockMenuItem[];
};

/**
 * The block actions menu, opened by a click on the grip or by Mod-/ at the caret: the features' block menu items in
 * the house dropdown, run through the facade. The menu hangs off an invisible trigger at the grip, because the grip
 * is the drag extension's own node and cannot be a React trigger. Without it the grip only drags. It draws nothing
 * while a host draws the chrome, or where there are no items.
 */
function DocumentEditorBlockMenu({ items: given, className, ...props }: DocumentEditorBlockMenuProps): ReactNode {
  const { editor, engine, chrome, contributions, blockMenuLabel, surface, gripMenu } =
    useDocumentEditor('DocumentEditorBlockMenu');
  const offered = chrome === 'host' ? [] : (given ?? contributions.blockMenu);
  const [anchor, setAnchor] = useState<DocumentEditorBlockMenuAnchor | null>(null);
  const handle = surface?.handle ?? null;
  const content = surface?.content ?? null;
  const opens = offered.length > 0;

  useEffect(() => {
    if (!handle || !opens) return;
    handle.setAttribute('aria-haspopup', 'menu');
    handle.setAttribute('aria-expanded', String(anchor !== null));
    return () => {
      handle.removeAttribute('aria-haspopup');
      handle.removeAttribute('aria-expanded');
    };
  }, [handle, opens, anchor]);

  // `DocumentEditorContent` tells a click on the grip from a drag, and hands the click here.
  useEffect(() => {
    if (!handle || !editor || !opens) return;
    gripMenu.current = (click) => {
      const rect = handle.getBoundingClientRect();
      if (!editor.run('selectBlockAt', { y: click.clientY, x: click.clientX, grip: true })) return;
      setAnchor({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
    };
    return () => {
      gripMenu.current = null;
    };
  }, [handle, editor, opens, gripMenu]);

  // The keyboard way to the same menu: Mod-/ picks what the grip beside the caret would, such as the list item
  // holding it, and opens the menu at that block.
  useEffect(() => {
    if (!content || !editor || !opens) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== '/') return;
      const view = (engine as { view?: { dom: Element; nodeDOM(pos: number): Node | null } } | null)?.view;
      const target = event.target instanceof Element ? event.target : null;
      // A code view keeps its own keys (Mod-/ comments a line in a code block). A field inside a block's view
      // takes the focus without moving the editor's selection, so the menu opens only once its view has
      // selected its own block; otherwise it would open on whatever block the caret last sat in.
      if (event.defaultPrevented || !view || !target || target.closest('.cm-editor')) return;
      if (target !== view.dom) {
        const selection = editor.getSelection();
        if (!selection.isNode || !view.nodeDOM(selection.from)?.contains(target)) return;
      }
      const caret = editor.caretRect();
      if (!caret || !editor.isEditable()) return;
      event.preventDefault();
      if (!editor.run('selectBlockAt', { y: (caret.top + caret.bottom) / 2, x: caret.left, caret: true })) return;
      const block = view.nodeDOM(editor.getSelection().from);
      if (!(block instanceof HTMLElement)) return;
      const rect = block.getBoundingClientRect();
      setAnchor({ top: rect.top, left: rect.left, width: 24, height: Math.min(rect.height, 24) });
    };
    content.addEventListener('keydown', onKeyDown);
    return () => content.removeEventListener('keydown', onKeyDown);
  }, [content, engine, editor, opens]);

  if (!editor || !content || !opens) return null;
  const run = (item: BlockMenuItem) => editor.run(item.command, item.args);
  const seen = new Set<string>();
  // Read while the menu renders, which is after the grip selected its block.
  const items = offered
    .flatMap((item) => (item.items ? item.items(editor) : [item]))
    .filter((item) => item.visible?.(editor) ?? true);

  return (
    <EditorTooltipProvider>
      <DropdownMenu
        open={anchor !== null}
        onOpenChange={(open) => {
          if (!open) setAnchor(null);
        }}
      >
        <DropdownMenuTrigger
          nativeButton={false}
          tabIndex={-1}
          aria-hidden
          render={<span className="pointer-events-none fixed" />}
          style={anchor ?? { top: 0, left: 0, width: 0, height: 0 }}
        />
        <DropdownMenuContent
          data-slot="document-editor-block-menu"
          aria-label={blockMenuLabel}
          align="start"
          side="bottom"
          // The text itself, so ProseMirror puts its selection back as the focus arrives.
          finalFocus={() => (engine as { view?: { dom?: HTMLElement } } | null)?.view?.dom ?? false}
          className={cn('w-52', className)}
          {...props}
        >
          {items.map((item) => {
            if (item.group !== undefined) {
              if (seen.has(item.group)) return null;
              seen.add(item.group);
              return (
                <DocumentEditorBlockMenuGroup
                  key={`group:${item.group}`}
                  editor={editor}
                  label={item.group}
                  items={items.filter((candidate) => candidate.group === item.group)}
                  run={run}
                />
              );
            }
            const reason = item.disabledReason?.(editor) ?? null;
            // As a move at either end of the block's parent: an item that names no reason may still not run here.
            const disabled = reason !== null || !editor.can(item.command, item.args);
            if (item.checkbox) {
              return (
                <span key={item.id} className="contents">
                  {item.separatorBefore && <DropdownMenuSeparator />}
                  <DocumentEditorBlockMenuReason reason={reason}>
                    <DropdownMenuCheckboxItem
                      checked={item.active?.(editor) ?? false}
                      disabled={disabled}
                      closeOnClick
                      onCheckedChange={() => run(item)}
                    >
                      {item.title}
                    </DropdownMenuCheckboxItem>
                  </DocumentEditorBlockMenuReason>
                </span>
              );
            }
            return (
              <span key={item.id} className="contents">
                {item.separatorBefore && <DropdownMenuSeparator />}
                <DocumentEditorBlockMenuReason reason={reason}>
                  <ChromeControl
                    icon={item.icon}
                    fallback={item.title}
                    iconSized="menu"
                    render={(control) => (
                      <DropdownMenuItem
                        variant={item.destructive ? 'destructive' : 'default'}
                        disabled={disabled}
                        onClick={() => run(item)}
                        {...control}
                      >
                        {control.children}
                        {item.icon != null && item.title}
                      </DropdownMenuItem>
                    )}
                  />
                </DocumentEditorBlockMenuReason>
              </span>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </EditorTooltipProvider>
  );
}

export {
  DocumentEditor,
  DocumentEditorBlockMenu,
  DocumentEditorBubbleMenu,
  DocumentEditorContent,
  DocumentEditorSlashMenu,
  DocumentEditorToolbar,
};
export type {
  DocumentEditorBlockMenuProps,
  DocumentEditorBubbleMenuProps,
  DocumentEditorProps,
  DocumentEditorSlashMenuProps,
  DocumentEditorToolbarProps,
};
