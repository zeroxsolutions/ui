'use client';

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { Tooltip, TooltipContent, TooltipProvider } from '@/registry/bases/base-ui/ui/tooltip';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';

type EditorTooltipSide = NonNullable<ComponentProps<typeof TooltipContent>['side']>;

/** What the tooltip hands its content. */
interface EditorTooltipState {
  popup: RefObject<HTMLDivElement | null>;
  open: boolean;
  /** Where it opens unless the content names a side. */
  side: EditorTooltipSide;
  /** How far from its control it is drawn. */
  offset: number;
}

const [EditorTooltipStateProvider, useEditorTooltip] = createFamilyContext<EditorTooltipState>('EditorTooltip');

/** A point of the viewport, as a pointer event reads one. */
interface EditorTooltipPoint {
  x: number;
  y: number;
}

/** The box in the viewport whose edges `left`, `top`, `right` and `bottom` are, its edges included. */
type EditorTooltipBox = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

function boxHolds({ left, top, right, bottom }: EditorTooltipBox, { x, y }: EditorTooltipPoint): boolean {
  return x >= left && x <= right && y >= top && y <= bottom;
}

/** Whether the two boxes have more in common than an edge. */
function boxesMeet(one: EditorTooltipBox, other: EditorTooltipBox): boolean {
  return one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom;
}

/**
 * Whether `point` is on the control, on its popup or on the way between them: in the hull of both, which is every box
 * the control's passes through as it grows or shrinks into the popup's, a share of 0 to 1 of the way.
 */
function reachHolds(control: EditorTooltipBox, popup: EditorTooltipBox, { x, y }: EditorTooltipPoint): boolean {
  // Each edge keeps the shares of the way at which the point is inside it.
  let from = 0;
  let to = 1;
  const keepWhere = (inside: number, change: number) => {
    if (change > 0) from = Math.max(from, -inside / change);
    else if (change < 0) to = Math.min(to, -inside / change);
    else if (inside < 0) to = -1;
  };
  keepWhere(x - control.left, control.left - popup.left);
  keepWhere(control.right - x, popup.right - control.right);
  keepWhere(y - control.top, control.top - popup.top);
  keepWhere(control.bottom - y, popup.bottom - control.bottom);
  return from <= to;
}

const TEXT_INPUT = /^(?:email|number|password|search|tel|text|url)$/;

/** Whether a press on `element` reaches text: a field's, an editable document's or a read-only one's. */
function isText(element: Element): boolean {
  if (element instanceof HTMLInputElement) return TEXT_INPUT.test(element.type);
  if (element instanceof HTMLTextAreaElement) return true;
  if (element.closest('button, select, label, summary, iframe, [role=button]')) return false;
  if (element instanceof HTMLElement && element.isContentEditable) return true;
  return element.closest('.ProseMirror[contenteditable=false]') !== null && element.closest('a[href]') === null;
}

const POINTER_EVENTS = ['pointerover', 'pointerenter', 'pointermove', 'mouseover', 'mouseenter', 'mousemove'] as const;

/**
 * Keeps the control a closed tooltip uncovers from opening its own under a pointer that has not moved: until the
 * pointer leaves `point`, no pointer event reaches the page.
 */
function keepStill(point: EditorTooltipPoint): void {
  const still = (event: MouseEvent) => {
    // A mouse event reads whole pixels where the pointer event of the same move reads parts of one.
    const moved = Math.abs(event.clientX - point.x) > 1 || Math.abs(event.clientY - point.y) > 1;
    if (!moved) event.stopPropagation();
    else for (const type of POINTER_EVENTS) window.removeEventListener(type, still, true);
  };
  for (const type of POINTER_EVENTS) window.addEventListener(type, still, true);
}

// The controls Escape closed tooltips over, each until the pointer leaves it. A page has one pointer and Escape closes
// the tooltips of every editor on it, so the press that closes one bar's refuses a control of another's.
const refused = new WeakSet<Element>();

/** Keeps a control under the pointer from opening its tooltip, one waiting to included, until the pointer leaves. */
function refuseUnderPointer(): void {
  for (const control of document.querySelectorAll('[data-base-ui-tooltip-trigger]:hover')) {
    refused.add(control);
    control.addEventListener('mouseleave', () => refused.delete(control), { once: true });
  }
}

/** The space between a control and its tooltip, and between two tooltips. */
const GAP = 4;

// The tooltips open on the page, each answering its box while something holds it. A focus on its way from one control
// to another opens the second's before the first's has closed.
const shown = new Set<() => DOMRect | null>();

/**
 * A tooltip of an editor's control, over the design system's `Tooltip`: hoverable and dismissible (WCAG 2.2 SC
 * 1.4.13), and never between the pointer and the text. It stays open while the pointer is on its control, on it or
 * between them; a press on it over text reaches that text, and over anything else is kept from what is under it and
 * takes no focus. One the keyboard's focus opened stays while that focus does, wherever the pointer goes; another
 * control's, which the pointer opens meanwhile, is drawn past it. Escape closes every one alone, whatever opened it,
 * and the next Escape is the page's. Compose it from `TooltipTrigger` and `EditorTooltipContent`, under an
 * `EditorTooltipProvider`.
 */
function EditorTooltip({ children }: { children: ReactNode }): ReactNode {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<EditorTooltipSide>('top');
  const actions = useRef<{ unmount(): void; close(): void } | null>(null);
  const control = useRef<Element | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  // What holds it open: the pointer, the focus the keyboard gave its control, or both.
  const hovered = useRef(false);
  const focused = useRef(false);
  // Where the pointer last was while it was open.
  const last = useRef<EditorTooltipPoint | null>(null);
  const [offset, setOffset] = useState(GAP);

  const holds = (point: EditorTooltipPoint) =>
    control.current !== null &&
    popup.current !== null &&
    reachHolds(control.current.getBoundingClientRect(), popup.current.getBoundingClientRect(), point);

  const isOn = (point: EditorTooltipPoint) =>
    [control.current, popup.current].some((each) => each && boxHolds(each.getBoundingClientRect(), point));

  // A control disabled under the focus loses it with no event.
  const focusHolds = () => focused.current && control.current?.contains(document.activeElement) === true;

  useEffect(() => {
    if (!open) return;
    const box = () =>
      hovered.current || focusHolds() ? (popup.current?.parentElement?.getBoundingClientRect() ?? null) : null;
    // Base UI places the popup after it is drawn.
    requestAnimationFrame(() => {
      const own = box();
      for (const each of shown) {
        const other = each === box ? null : each();
        if (!own || !other || !boxesMeet(own, other)) continue;
        setOffset(GAP + GAP + Math.max(own.bottom - other.top, other.bottom - own.top));
      }
    });
    shown.add(box);
    return () => {
      shown.delete(box);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    /** Lets a press at `point` through the popup to the text under it, and to nothing else there. */
    const aim = (point: EditorTooltipPoint) => {
      const element = popup.current;
      if (!element) return;
      const under = document.elementsFromPoint(point.x, point.y).filter((each) => !element.contains(each));
      element.style.pointerEvents = under.slice(0, 1).some(isText) ? 'none' : 'auto';
    };
    const closeUnheld = () => {
      if (!hovered.current && !focusHolds()) actions.current?.close();
    };
    const move = (event: MouseEvent) => {
      const point = { x: event.clientX, y: event.clientY };
      last.current = point;
      aim(point);
      hovered.current = isOn(point) || (hovered.current && holds(point));
      // Off text onto a control under the popup, a move was aimed at the control before the popup took it back, and
      // in the gap it is aimed at a control of the bar's other row, whose own tooltip would open in this one's place.
      const { target } = event;
      const own = target instanceof Element && (popup.current?.contains(target) || control.current?.contains(target));
      if (hovered.current && target instanceof Element && !own && !isText(target)) event.stopPropagation();
      closeUnheld();
    };
    const leave = () => {
      hovered.current = false;
      closeUnheld();
    };
    // On the window, before the text, a popup or a dialog under the tooltip takes the key.
    const keyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      refuseUnderPointer();
      if (last.current) keepStill(last.current);
      actions.current?.close();
    };
    const closed = new AbortController();
    const { signal } = closed;
    for (const type of POINTER_EVENTS) window.addEventListener(type, move, { capture: true, signal });
    document.documentElement.addEventListener('mouseleave', leave, { signal });
    window.addEventListener('keydown', keyDown, { capture: true, signal });
    return () => closed.abort();
  }, [open]);

  return (
    <EditorTooltipStateProvider value={{ popup, open, side, offset }}>
      <Tooltip
        open={open}
        actionsRef={actions}
        // Base UI's own hover asks what is under the pointer, which is the text where the popup lets it through, and
        // this is the prop that takes its positioner out of the pointer's way. `holds` keeps the popup hoverable.
        disableHoverablePopup
        onOpenChange={(next, details) => {
          if (next) {
            if (details.reason === 'trigger-hover' && details.trigger && refused.has(details.trigger)) return;
            control.current = details.trigger ?? null;
            if (!open) {
              last.current = null;
              setOffset(GAP);
            }
            if (details.reason === 'trigger-focus') focused.current = true;
            else hovered.current = true;
            setSide(control.current?.closest('[data-side]')?.getAttribute('data-side') === 'bottom' ? 'bottom' : 'top');
            setOpen(true);
            return;
          }
          const { reason } = details;
          if (reason === 'trigger-focus') focused.current = false;
          // Another control's tooltip opened, or the control is gone.
          else if (reason === 'none') {
            // The pointer may rest on the control since before it opened, and on the popup over the text, unfelt there.
            hovered.current =
              control.current?.matches(':hover') === true || (last.current !== null && isOn(last.current));
          } else if (reason !== 'trigger-hover') {
            hovered.current = false;
            // A press ends no hold of the focus's.
            if (reason !== 'trigger-press' && reason !== 'outside-press') focused.current = false;
          }
          if (!hovered.current && !focusHolds()) setOpen(false);
        }}
      >
        {children}
      </Tooltip>
    </EditorTooltipStateProvider>
  );
}

/** What the tooltip says, on the side of its toolbar away from what the toolbar points at unless given `side`. */
function EditorTooltipContent({
  side,
  style,
  onMouseDown,
  ...props
}: Omit<ComponentProps<typeof TooltipContent>, 'ref' | 'style'> & { style?: CSSProperties }): ReactNode {
  const state = useEditorTooltip('EditorTooltipContent');
  return (
    <TooltipContent
      data-slot="editor-tooltip-content"
      {...props}
      ref={state.popup}
      side={side ?? state.side}
      sideOffset={state.offset}
      // Closing, it takes no press; `EditorTooltip` lets a press through it while it is open.
      style={{ ...style, pointerEvents: state.open ? 'auto' : undefined }}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        event.preventDefault();
      }}
    />
  );
}

/** A toolbar's tooltips: the first opens after the pointer rests on its control, the next along the bar at once. */
function EditorTooltipProvider(props: ComponentProps<typeof TooltipProvider>): ReactNode {
  return <TooltipProvider delay={400} {...props} />;
}

export { EditorTooltip, EditorTooltipContent, EditorTooltipProvider };
