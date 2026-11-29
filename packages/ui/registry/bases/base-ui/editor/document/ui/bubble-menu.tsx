'use client';

import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { TextAlignCenterIcon } from '@/registry/bases/base-ui/icons/lucide/text-align-center-icon';
import { TextAlignEndIcon } from '@/registry/bases/base-ui/icons/lucide/text-align-end-icon';
import { TextAlignJustifyIcon } from '@/registry/bases/base-ui/icons/lucide/text-align-justify-icon';
import { TextAlignStartIcon } from '@/registry/bases/base-ui/icons/lucide/text-align-start-icon';
import { Toggle } from '@/registry/bases/base-ui/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/registry/bases/base-ui/ui/toggle-group';
import { Popover } from '@/registry/bases/base-ui/ui/popover';
import { TooltipTrigger } from '@/registry/bases/base-ui/ui/tooltip';
import { EditorTooltip, EditorTooltipContent, EditorTooltipProvider } from './editor-tooltip';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import type { BubbleItem, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { TEXT_ALIGNS, type TextAlign } from '@zeroxsolutions/editor-core/template/layout/index';
import { DEFAULT_LAYOUT_WORDS, type LayoutWords } from '../layout/layout-words';
import { selectionRect, selectionWithin, type Point } from './selection-rect';
import { RectPopover } from './rect-popover';
import { ChromeControl } from './chrome-control';
import { ColorMenu } from './color-menu';
import { useToolbarKeys } from '@/registry/bases/base-ui/hooks/use-toolbar-keys';

/**
 * The args of a bubble item drawn as a control of its own rather than a toggle: an item whose command is
 * `setTextAlign` draws the text alignment group, one whose command is `setTextColor` the colour menu, each in
 * `words`. Neither is drawn where the editor cannot run its command, as without `blockLayout`.
 */
interface BubbleMenuControlArgs {
  readonly words: LayoutWords;
}

function wordsOf(item: BubbleItem): LayoutWords {
  const args = item.args as Partial<BubbleMenuControlArgs> | undefined;
  return args?.words ?? DEFAULT_LAYOUT_WORDS;
}

const TEXT_ALIGN_ICONS = {
  start: TextAlignStartIcon,
  center: TextAlignCenterIcon,
  end: TextAlignEndIcon,
  justify: TextAlignJustifyIcon,
} as const satisfies Record<TextAlign, unknown>;

/** The alignment of the first line the selection touches; a line that sets none reads as `start`. */
function textAlignIn(editor: IEditor): TextAlign {
  return (
    TEXT_ALIGNS.find(
      (align) => editor.isActive('paragraph', { textAlign: align }) || editor.isActive('heading', { textAlign: align }),
    ) ?? 'start'
  );
}

/**
 * The alignment of the lines the selection touches: a toggle per alignment the editor allows there, so the email
 * editor, which refuses `justify`, offers three. Nothing where it allows none, as in a code block.
 */
function BubbleMenuTextAlign({ editor, words }: { editor: IEditor; words: LayoutWords }): ReactNode {
  const offered = TEXT_ALIGNS.filter((align) => editor.can('setTextAlign', { align }));
  if (offered.length === 0) return null;
  return (
    <ToggleGroup
      data-slot="bubble-menu-text-align"
      aria-label={words.textAlign}
      size="sm"
      // At the group's edge the arrow keys go on to the bubble's next control.
      loopFocus={false}
      value={[textAlignIn(editor)]}
      onValueChange={(values) => {
        const [picked] = values as TextAlign[];
        if (picked !== undefined) editor.run('setTextAlign', { align: picked });
      }}
    >
      {offered.map((align) => (
        <ChromeControl
          key={align}
          icon={TEXT_ALIGN_ICONS[align]}
          iconSized="toolbar"
          render={(control) => (
            <EditorTooltip>
              <TooltipTrigger
                render={
                  <ToggleGroupItem
                    value={align}
                    aria-label={words.textAligns[align]}
                    // Keep focus (and the selection) on mousedown so the command applies.
                    onMouseDown={(event) => event.preventDefault()}
                    {...control}
                  />
                }
              />
              <EditorTooltipContent>{words.textAligns[align]}</EditorTooltipContent>
            </EditorTooltip>
          )}
        />
      ))}
    </ToggleGroup>
  );
}

/** Every string the bubble menu draws. */
interface BubbleMenuMessages {
  /** The bubble's accessible name, which tells it from the editor's toolbar. */
  label: string;
}

const DEFAULT_BUBBLE_MENU_MESSAGES: BubbleMenuMessages = { label: 'Selection formatting' };

type BubbleMenuProps = Omit<
  ComponentProps<typeof RectPopover>,
  'rect' | 'children' | 'side' | 'align' | 'initialFocus' | 'finalFocus'
> & {
  editor: IEditor;
  items: BubbleItem[];
  /** The editor's DOM root, to scope the selection to this editor. */
  container?: HTMLElement | null;
  /** The host's words for any string the bubble draws; the rest stay English. `aria-label` names it over these. */
  messages?: Partial<BubbleMenuMessages>;
};

/**
 * The selection bubble menu: a floating formatting toolbar over a non-empty text selection, positioned from the
 * browser's selection geometry rather than the engine's, its buttons dispatching their commands through the
 * `IEditor` facade. The bar is a `Popover` anchored to the selection by `RectPopover`, opening without taking the
 * focus, so the selection stays; Alt+F10 from the text moves into it, and the arrow keys, Home and End move between
 * its controls, as in `EditorToolbar`, and Escape or Shift+Tab goes back to the text. Tab closes it and moves on past
 * the editor, unless the text takes the key. Its buttons are the design-system `Toggle` in a `Tooltip`; the items
 * `BubbleMenuControlArgs` names draw the text alignment group and the colour menu instead.
 */
function BubbleMenu({
  editor,
  items,
  container,
  messages,
  className,
  ref,
  onFocus,
  onClickCapture,
  onKeyDown,
  onKeyDownCapture,
  ...props
}: BubbleMenuProps): ReactNode {
  const text = { ...DEFAULT_BUBBLE_MENU_MESSAGES, ...messages };
  const [rect, setRect] = useState<Point | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const { handlers, enter } = useToolbarKeys(bubble);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      bubble.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );
  const shown = rect !== null;
  // Alt+F10 from the selected text moves into the bar, before a block toolbar around the text hears it.
  useEffect(() => {
    if (!shown) return;
    const keyDown = (event: KeyboardEvent) => {
      if (event.key !== 'F10' || !event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
      if (!editor.isFocused() || !enter()) return;
      event.preventDefault();
    };
    document.addEventListener('keydown', keyDown, true);
    return () => document.removeEventListener('keydown', keyDown, true);
  }, [editor, shown, enter]);
  // While the colour menu is open the focus is in it, which would hide the bar it opened from.
  const held = useRef(false);
  // The element the text is written in, as it last held the focus.
  const written = useRef<HTMLElement | null>(null);
  const focusText = () => written.current?.focus({ preventScroll: true });
  // The control just pressed while the bar held the focus, which a command's own focus on the text gives it back to.
  const pressed = useRef<HTMLElement | null>(null);
  // The selection the bar was left by Tab over; it stays closed while the text keeps the focus on that selection.
  const left = useRef<{ from: number; to: number } | null>(null);
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    const inBar = () => bubble.current?.contains(document.activeElement) === true;
    let place: Point | null = null;
    // Where the bar last was. Focus on its way between the text and the bar is for a moment in neither.
    let last: Point | null = null;
    const update = () => {
      if (held.current) {
        // A colour picked re-renders the bar where it is.
        setRect((current) => (current ? { ...current } : current));
        return;
      }
      const within = inBar();
      const focused = editor.isFocused();
      if (focused && !within && document.activeElement instanceof HTMLElement) written.current = document.activeElement;
      const selection = editor.getSelection();
      if (!focused || selection.from !== left.current?.from || selection.to !== left.current.to) left.current = null;
      // A command redraws the text while the focus is in the bar, and the browser's selection is out of it until the
      // text next takes the focus; the engine's is kept, so the bar stays where it was, though the command took the
      // control pressed out of it.
      const kept = within || pressed.current !== null;
      const selected = selectionWithin(container ?? null);
      const active =
        editor.isEditable() &&
        // Hide when focus leaves the editor and the bar: a blurred selection stays visually
        // "selected" in the DOM, so without this the bar would linger after an
        // outside click. Formatting buttons `preventDefault` on mousedown, so
        // clicking one keeps focus and the bar stays open.
        (focused || kept) &&
        left.current === null &&
        !selection.empty &&
        // Only a text range gets the formatting bar — never a whole-node
        // selection (a block picked up by the drag handle, a selected image),
        // which would otherwise pop the bar open mid-drag.
        !selection.isNode &&
        (selected || kept);
      const shownAt = place !== null;
      if (!active) place = null;
      else if (selected) place = last = selectionRect();
      else place = last;
      setRect(place);
      if (shownAt && place === null) {
        pressed.current = null;
        // Given back as the bar closes, not once it has faded out, when the focus may have been moved since.
        if (within) focusText();
      }
    };
    update();
    refresh.current = update;
    // Drive off the engine's selection/focus events (fired with `getSelection()`
    // already current), not the raw DOM `selectionchange` — that runs a tick
    // before the engine syncs, so a dblclick / keyboard selection read stale and
    // the bar never appeared. `onChange` covers edits that reshape the selection.
    const offSelection = editor.onSelectionUpdate(update);
    const offChange = editor.onChange(update);
    // The text has the focus, and the engine has yet to write its selection to the browser, which only the page tells.
    let returning = false;
    // The focus moving between the text and the bar is no selection change.
    const focusIn = (event: FocusEvent) => {
      const control = pressed.current;
      if (control && event.target !== control) {
        if (!control.isConnected && event.target === bubble.current) {
          // The popup takes the focus a control taken out of it held; the bar's own keys start from a control.
          bubble.current?.querySelector<HTMLElement>('button:enabled')?.focus();
        } else if (event.target !== written.current) {
          if (control.isConnected || !inBar()) pressed.current = null;
        }
        // The engine writes its selection to the browser right after it focuses the text.
        else {
          queueMicrotask(() => {
            if (pressed.current === control && document.activeElement === written.current) control.focus();
          });
        }
      }
      update();
      returning = place === null && editor.isFocused() && !editor.getSelection().empty;
    };
    document.addEventListener('focusin', focusIn);
    const selectionChange = () => {
      if (!returning || !selectionWithin(container ?? null)) return;
      returning = false;
      update();
    };
    document.addEventListener('selectionchange', selectionChange);
    // Nor is the focus leaving the bar for nothing, as on a click on the page's own text, which fires no `focusin`.
    const focusOut = (event: FocusEvent) => {
      if (event.relatedTarget === null) update();
    };
    document.addEventListener('focusout', focusOut);
    // The writer's next key or press is after the command, so a focus on the text from then on is theirs.
    const release = () => {
      if (pressed.current === null) return;
      pressed.current = null;
      // The command may have left the focus in neither the text nor the bar, which no event tells from here on.
      update();
    };
    document.addEventListener('keydown', release, true);
    document.addEventListener('pointerdown', release, true);
    // On the window, after the text and the host have heard the key: a list, a table or a code block takes Tab first.
    // It is not cancelled: the browser moves the focus on from the text, the popup's focus guards gone by then.
    const leave = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.defaultPrevented || held.current || place === null) return;
      if (inBar()) focusText();
      else if (document.activeElement !== written.current) return;
      const { from, to } = editor.getSelection();
      left.current = { from, to };
      flushSync(update);
    };
    window.addEventListener('keydown', leave);
    return () => {
      offSelection();
      offChange();
      document.removeEventListener('focusin', focusIn);
      document.removeEventListener('selectionchange', selectionChange);
      document.removeEventListener('focusout', focusOut);
      document.removeEventListener('keydown', release, true);
      document.removeEventListener('pointerdown', release, true);
      window.removeEventListener('keydown', leave);
    };
  }, [editor, container]);

  // Escape and Shift+Tab in the bar go back to the text. Before a control's tooltip, which takes Escape to close itself,
  // and kept from a dialog around the editor. A key pressed in a control's menu reaches here through its portal, and is
  // the menu's.
  const back: NonNullable<BubbleMenuProps['onKeyDownCapture']> = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || held.current) return;
    if (!(event.key === 'Tab' && event.shiftKey) && event.key !== 'Escape') return;
    if (!bubble.current?.contains(event.target as Node)) return;
    event.stopPropagation();
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    focusText();
  };

  return (
    <Popover open={Boolean(rect)}>
      <RectPopover
        rect={rect}
        side="top"
        align="center"
        // The editor owns the caret: the bar gives the focus back itself, where it closes with the focus in it.
        initialFocus={false}
        finalFocus={false}
        // Fading out, it and its focus guards would still be in the Tab order.
        inert={!shown}
        role="toolbar"
        aria-label={text.label}
        data-slot="bubble-menu"
        // A screen narrower than the row wraps it, so every control stays in reach.
        size="row"
        className={cn('cn-editor-toolbar flex flex-row flex-wrap items-center', className)}
        {...props}
        ref={attach}
        // The host's handlers run first; one that calls `preventDefault` keeps the key from the bar.
        onFocus={(event) => {
          onFocus?.(event);
          handlers.onFocus(event);
        }}
        onClickCapture={(event) => {
          onClickCapture?.(event);
          const { activeElement } = document;
          if (activeElement instanceof HTMLElement && bubble.current?.contains(activeElement))
            pressed.current = activeElement;
        }}
        onKeyDownCapture={(event) => {
          onKeyDownCapture?.(event);
          if (!event.defaultPrevented) back(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          handlers.onKeyDown(event);
        }}
      >
        <EditorTooltipProvider>
          {items.map((item) => {
            if (item.command === 'setTextAlign') {
              return <BubbleMenuTextAlign key={item.id} editor={editor} words={wordsOf(item)} />;
            }
            if (item.command === 'setTextColor') {
              if (!editor.can('setTextColor', { token: null })) return null;
              return (
                <ColorMenu
                  key={item.id}
                  editor={editor}
                  words={wordsOf(item)}
                  onOpenChange={(open) => {
                    held.current = open;
                    if (!open) refresh.current();
                  }}
                />
              );
            }
            const active = item.activeWhen ? editor.isActive(item.activeWhen) : false;
            return (
              <ChromeControl
                key={item.id}
                icon={item.icon}
                fallback={item.title}
                iconSized="toolbar"
                render={(control) => (
                  <EditorTooltip>
                    <TooltipTrigger
                      render={
                        <Toggle
                          size="sm"
                          pressed={active}
                          aria-label={item.title}
                          // Keep focus (and the selection) on mousedown so the command applies.
                          onMouseDown={(event) => event.preventDefault()}
                          onPressedChange={() => editor.run(item.command, item.args)}
                          {...control}
                        />
                      }
                    />
                    <EditorTooltipContent>{item.title}</EditorTooltipContent>
                  </EditorTooltip>
                )}
              />
            );
          })}
        </EditorTooltipProvider>
      </RectPopover>
    </Popover>
  );
}

export { BubbleMenu, DEFAULT_BUBBLE_MENU_MESSAGES };
export type { BubbleMenuControlArgs, BubbleMenuMessages, BubbleMenuProps };
