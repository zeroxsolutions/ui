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

/** Whether `point` is in the gap between the control and its popup, on the way from one to the other. */
function gapHolds(control: EditorTooltipBox, popup: EditorTooltipBox, point: EditorTooltipPoint): boolean {
  const { x, y } = point;
  const between =
    (y >= Math.min(control.bottom, popup.bottom) && y <= Math.max(control.top, popup.top)) ||
    (x >= Math.min(control.right, popup.right) && x <= Math.max(control.left, popup.left));
  return between && reachHolds(control, popup, point);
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
    if (!moved) event.stopImmediatePropagation();
    else for (const type of POINTER_EVENTS) window.removeEventListener(type, still, true);
  };
  for (const type of POINTER_EVENTS) window.addEventListener(type, still, true);
}

// The controls Escape closed tooltips over, each until the pointer leaves it.
const refused = new WeakSet<Element>();

/** Keeps a control under the pointer from opening its tooltip, one waiting to open included, until the pointer leaves. */
function refuseUnderPointer(): void {
  for (const control of document.querySelectorAll('[data-base-ui-tooltip-trigger]:hover')) {
    refused.add(control);
    control.addEventListener('mouseleave', () => refused.delete(control), { once: true });
  }
}

/**
 * A tooltip of an editor's control, over the design system's `Tooltip`: hoverable and dismissible (WCAG 2.2 SC
 * 1.4.13), and never between the pointer and the text. It stays open while the pointer is on its control, on it or
 * between them; a press on it over text reaches that text, and over anything else is kept from what is under it and
 * takes no focus. Escape closes it alone, whatever opened it, and the next Escape is the page's. Compose it from `TooltipTrigger` and `EditorTooltipContent`, under an `EditorTooltipProvider`.
 */
function EditorTooltip({ children }: { children: ReactNode }): ReactNode {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<EditorTooltipSide>('top');
  const actions = useRef<{ unmount(): void; close(): void } | null>(null);
  const control = useRef<Element | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  // Whether the pointer holds it open, which the focus can do without it.
  const hovered = useRef(false);

  const holds = (point: EditorTooltipPoint, within = reachHolds) =>
    control.current !== null &&
    popup.current !== null &&
    within(control.current.getBoundingClientRect(), popup.current.getBoundingClientRect(), point);

  useEffect(() => {
    if (!open) return;
    let last: EditorTooltipPoint | null = null;
    /** Lets the next press at `point` through to the text under the popup; answers whether the popup takes it. */
    const aim = (point: EditorTooltipPoint): boolean => {
      const element = popup.current;
      if (!element || !boxHolds(element.getBoundingClientRect(), point)) {
        if (element) element.style.pointerEvents = 'auto';
        return false;
      }
      const under = document.elementsFromPoint(point.x, point.y).find((each) => !element.contains(each));
      const taken = !under || !isText(under);
      element.style.pointerEvents = taken ? 'auto' : 'none';
      return taken;
    };
    const move = (event: MouseEvent) => {
      const point = { x: event.clientX, y: event.clientY };
      last = point;
      // Off text onto a control under the popup, a move was aimed at the control before the popup took it back, and
      // in the gap it is aimed at a control of the bar's other row, whose own tooltip would open in this one's place.
      const passing = aim(point) || (hovered.current && holds(point, gapHolds));
      const target = event.target instanceof Element ? event.target : null;
      if (passing && target && !popup.current?.contains(target) && !control.current?.contains(target)) {
        if (!isText(target)) event.stopImmediatePropagation();
      }
      if (hovered.current && !holds(point)) actions.current?.close();
    };
    const leave = () => {
      if (hovered.current) actions.current?.close();
    };
    // On the window, before the text, a popup or a dialog under the tooltip takes the key.
    const keyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      refuseUnderPointer();
      if (last) keepStill(last);
      actions.current?.close();
    };
    for (const type of POINTER_EVENTS) window.addEventListener(type, move, true);
    document.documentElement.addEventListener('mouseleave', leave);
    window.addEventListener('keydown', keyDown, true);
    return () => {
      for (const type of POINTER_EVENTS) window.removeEventListener(type, move, true);
      document.documentElement.removeEventListener('mouseleave', leave);
      window.removeEventListener('keydown', keyDown, true);
    };
  }, [open]);

  return (
    <EditorTooltipStateProvider value={{ popup, open, side }}>
      <Tooltip
        open={open}
        actionsRef={actions}
        // Base UI's own hover asks what is under the pointer, which is the text where the popup lets it through, and
        // this is the prop that takes its positioner out of the pointer's way. `holds` keeps the popup hoverable.
        disableHoverablePopup
        onOpenChange={(next, details) => {
          if (next && details.reason === 'trigger-hover' && details.trigger && refused.has(details.trigger)) {
            details.cancel();
            return;
          }
          if (next) {
            control.current = details.trigger ?? control.current;
            hovered.current = details.reason === 'trigger-hover' || (open && hovered.current);
            setSide(control.current?.closest('[data-side]')?.getAttribute('data-side') === 'bottom' ? 'bottom' : 'top');
            setOpen(true);
            return;
          }
          const { event, reason } = details;
          const left = reason === 'trigger-hover' && event instanceof MouseEvent;
          if (left && holds({ x: event.clientX, y: event.clientY })) hovered.current = true;
          // The focus leaving the control closes nothing the pointer holds.
          else if (reason !== 'trigger-focus' || !hovered.current) {
            hovered.current = false;
            setOpen(false);
            return;
          }
          details.cancel();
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
      // Closing, it takes no press; `EditorTooltip` lets a press through it while it is open.
      style={{ ...style, pointerEvents: state.open ? 'auto' : undefined }}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        event.preventDefault();
      }}
    />
  );
}

/** A toolbar's tooltips: the first opens after the pointer rests on its control, the next ones along the bar at once. */
function EditorTooltipProvider(props: ComponentProps<typeof TooltipProvider>): ReactNode {
  return <TooltipProvider delay={400} {...props} />;
}

export { EditorTooltip, EditorTooltipContent, EditorTooltipProvider };
