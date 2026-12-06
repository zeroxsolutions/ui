'use client';

import {
  useCallback,
  useRef,
  useState,
  type ComponentProps,
  type ForwardRefExoticComponent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefAttributes,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Workflow } from 'lucide-react';
import { useAnimatedIcon, type AnimatedIconHandle } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { MaximizeIcon } from '@/registry/bases/base-ui/icons/lucide/maximize-icon';
import { MinusIcon } from '@/registry/bases/base-ui/icons/lucide/minus-icon';
import { PlusIcon } from '@/registry/bases/base-ui/icons/lucide/plus-icon';
import { RotateCcwIcon } from '@/registry/bases/base-ui/icons/lucide/rotate-ccw-icon';
import { Alert, AlertDescription, AlertTitle } from '@/registry/bases/base-ui/ui/alert';
import { FloatingToolbar } from '@/registry/bases/base-ui/components/layout/floating-toolbar';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/registry/bases/base-ui/ui/empty';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import type { MermaidRenderState } from './use-mermaid-render';

interface Transform {
  x: number;
  y: number;
  k: number;
}

const IDENTITY: Transform = { x: 0, y: 0, k: 1 };
const MIN_SCALE = 0.1;
const MAX_SCALE = 8;
/** The factor one press of a zoom button or key scales by. */
const ZOOM_STEP = 1.2;
/** How far, in CSS pixels, one arrow key moves the diagram. */
const PAN_STEP = 40;

const clamp = (value: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, value));

const diagramCanvasVariants = cva('cn-editor-diagram-canvas relative flex h-full flex-col overflow-hidden', {
  variants: {
    // `flush` draws no surface of its own, for a canvas set inside one, such as a card's body.
    variant: { card: 'cn-editor-diagram', flush: '' },
  },
  defaultVariants: { variant: 'card' },
});

type DiagramCanvasProps = Omit<ComponentProps<'div'>, 'children'> &
  VariantProps<typeof diagramCanvasVariants> & {
    /** The render to draw, from `useMermaidRender`. */
    state: MermaidRenderState;
  };

/**
 * A drawn diagram in a viewport that pans and zooms: by dragging and the wheel, by the zoom toolbar's buttons, and,
 * with the viewport focused, by the arrow keys, `+`, `-` and `0` to reset. A render that failed keeps the last
 * good drawing under a destructive alert; an empty source shows an empty state and no toolbar. `data-status`
 * carries the render's status.
 */
function DiagramCanvas({ state, variant, className, ...props }: DiagramCanvasProps): ReactNode {
  const { svg, status, error, line } = state;
  const [transform, setTransform] = useState<Transform>(IDENTITY);

  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const transformRef = useRef(transform);
  transformRef.current = transform;
  const pan = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const current = transformRef.current;
    pan.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origX: current.x,
      origY: current.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = pan.current;
    if (!active || active.pointerId !== event.pointerId) return;
    setTransform((prev) => ({
      ...prev,
      x: active.origX + (event.clientX - active.startX),
      y: active.origY + (event.clientY - active.startY),
    }));
  };

  const endPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pan.current?.pointerId !== event.pointerId) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    pan.current = null;
  };

  const zoomAt = useCallback((factor: number, cx: number, cy: number) => {
    setTransform((prev) => {
      const k = clamp(prev.k * factor, MIN_SCALE, MAX_SCALE);
      const ratio = k / prev.k;
      return {
        k,
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio,
      };
    });
  }, []);

  const onWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rect = viewportRef.current?.getBoundingClientRect();
    const cx = rect ? event.clientX - rect.left : 0;
    const cy = rect ? event.clientY - rect.top : 0;
    zoomAt(event.deltaY < 0 ? 1.1 : 1 / 1.1, cx, cy);
  };

  const zoomCentred = (factor: number) => {
    const viewport = viewportRef.current;
    const cx = viewport ? viewport.clientWidth / 2 : 0;
    const cy = viewport ? viewport.clientHeight / 2 : 0;
    zoomAt(factor, cx, cy);
  };

  const fit = useCallback(() => {
    const viewport = viewportRef.current;
    const svgEl = contentRef.current?.querySelector('svg');
    if (!viewport || !svgEl) {
      setTransform(IDENTITY);
      return;
    }
    const rect = svgEl.getBoundingClientRect();
    const currentK = transformRef.current.k || 1;
    const intrinsicW = rect.width / currentK;
    const intrinsicH = rect.height / currentK;
    if (intrinsicW === 0 || intrinsicH === 0) {
      setTransform(IDENTITY);
      return;
    }
    const cw = viewport.clientWidth;
    const ch = viewport.clientHeight;
    const k = clamp(Math.min(cw / intrinsicW, ch / intrinsicH) * 0.95, MIN_SCALE, MAX_SCALE);
    setTransform({
      k,
      x: (cw - intrinsicW * k) / 2,
      y: (ch - intrinsicH * k) / 2,
    });
  }, []);

  const reset = useCallback(() => setTransform(IDENTITY), []);

  const panBy = (dx: number, dy: number) => setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));

  const keys: Readonly<Record<string, () => void>> = {
    '+': () => zoomCentred(ZOOM_STEP),
    '=': () => zoomCentred(ZOOM_STEP),
    '-': () => zoomCentred(1 / ZOOM_STEP),
    '0': reset,
    // An arrow shows more of the diagram on its side, so the drawing moves the other way.
    ArrowLeft: () => panBy(PAN_STEP, 0),
    ArrowRight: () => panBy(-PAN_STEP, 0),
    ArrowUp: () => panBy(0, PAN_STEP),
    ArrowDown: () => panBy(0, -PAN_STEP),
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const action = keys[event.key];
    if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    action();
  };

  const drawn = status !== 'empty';

  return (
    <div
      data-slot="diagram-canvas"
      data-status={status}
      className={cn(diagramCanvasVariants({ variant }), className)}
      {...props}
    >
      <div
        ref={viewportRef}
        data-slot="diagram-canvas-viewport"
        role="group"
        aria-label="Diagram"
        aria-keyshortcuts={drawn ? '+ - 0 ArrowLeft ArrowRight ArrowUp ArrowDown' : undefined}
        tabIndex={drawn ? 0 : undefined}
        className="focus-visible:outline-ring relative flex-1 touch-none overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onWheel={onWheel}
        onKeyDown={drawn ? onKeyDown : undefined}
      >
        {drawn ? (
          <div
            ref={contentRef}
            className="absolute top-0 left-0 origin-top-left will-change-transform"
            style={{
              transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
            }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <Empty className="absolute inset-0 h-full">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Workflow />
              </EmptyMedia>
              <EmptyTitle>No diagram yet</EmptyTitle>
              <EmptyDescription>Write Mermaid source to render a diagram.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>

      {drawn && (
        <FloatingToolbar aria-label="Zoom controls" className="absolute right-2 bottom-2">
          <DiagramCanvasZoomButton icon={MinusIcon} label="Zoom out" onClick={() => zoomCentred(1 / ZOOM_STEP)} />
          <span
            data-slot="diagram-canvas-zoom"
            aria-live="polite"
            className="text-muted-foreground min-w-10 text-center text-xs tabular-nums"
          >
            {Math.round(transform.k * 100)}%
          </span>
          <DiagramCanvasZoomButton icon={PlusIcon} label="Zoom in" onClick={() => zoomCentred(ZOOM_STEP)} />
          <DiagramCanvasZoomButton icon={MaximizeIcon} label="Fit to view" onClick={fit} />
          <DiagramCanvasZoomButton icon={RotateCcwIcon} label="Reset view" onClick={reset} />
        </FloatingToolbar>
      )}

      {status === 'error' && (
        <Alert variant="destructive" className="absolute inset-x-2 bottom-2 w-auto">
          <AlertTitle>Diagram error{line ? ` — line ${line}` : ''}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

/** A zoom toolbar's icon button, named by `label`; its icon plays while the pointer or the focus is on it. */
function DiagramCanvasZoomButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: ForwardRefExoticComponent<RefAttributes<AnimatedIconHandle>>;
  label: string;
  onClick: () => void;
}): ReactNode {
  const { ref, handlers } = useAnimatedIcon();
  return (
    <Button
      data-slot="diagram-canvas-zoom-button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      onClick={onClick}
      {...handlers}
    >
      <Icon ref={ref} aria-hidden />
    </Button>
  );
}

export { DiagramCanvas };
export type { DiagramCanvasProps };
