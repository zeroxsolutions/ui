import { cdp } from 'vitest/browser';

/** A point in the spec's own viewport, as `getBoundingClientRect` reads one. */
export interface Point {
  x: number;
  y: number;
}

/** The centre of `element`, in the spec's own viewport. */
export function centreOf(element: Element): Point {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** `point` in the page around the spec's frame, where the browser's input lands. */
function onPage({ x, y }: Point): Point {
  const frame = window.frameElement?.getBoundingClientRect();
  const scale = frame && window.innerWidth > 0 ? frame.width / window.innerWidth : 1;
  return { x: (frame?.left ?? 0) + x * scale, y: (frame?.top ?? 0) + y * scale };
}

/**
 * A mouse's press, move or release at `point`, carried out by the browser's own input, as a person's is; unlike
 * `userEvent.dragAndDrop`, a spec can press a key between the press and the release. `hover` moves it with no button
 * held. `clickCount` is 2 for a double click's second press and release.
 */
export async function mouse(
  type: 'press' | 'move' | 'release' | 'hover',
  point: Point,
  clickCount: 1 | 2 = 1,
): Promise<void> {
  const at = onPage(point);
  const moves = type === 'move' || type === 'hover';
  await cdp().send('Input.dispatchMouseEvent', {
    type: type === 'press' ? 'mousePressed' : moves ? 'mouseMoved' : 'mouseReleased',
    x: at.x,
    y: at.y,
    button: type === 'hover' ? 'none' : 'left',
    buttons: type === 'release' || type === 'hover' ? 0 : 1,
    clickCount: moves ? 0 : clickCount,
  });
}

/** How many moves carry the pointer between two points, so it never skips what is between them, as a hand's does not. */
const STEPS = 10;

/** Moves the mouse from `from` to `to` in small moves with no button held, resting nowhere on the way. */
export async function glide(from: Point, to: Point, steps = STEPS): Promise<void> {
  for (let step = 1; step <= steps; step += 1) {
    await mouse('hover', {
      x: from.x + ((to.x - from.x) * step) / steps,
      y: from.y + ((to.y - from.y) * step) / steps,
    });
  }
}

/** A single or a double click at `point`, where the mouse already is. */
export async function pressAt(point: Point, count: 1 | 2 = 1): Promise<void> {
  for (let click = 1; click <= count; click += 1) {
    await mouse('press', point, click as 1 | 2);
    await mouse('release', point, click as 1 | 2);
  }
}

/**
 * A finger's touch, move or lift at `point`, carried out by the browser's own touch input; the page reads it as
 * pointer events of type `touch`.
 */
export async function touch(type: 'start' | 'move' | 'end', point: Point): Promise<void> {
  const at = onPage(point);
  await cdp().send('Input.dispatchTouchEvent', {
    type: type === 'start' ? 'touchStart' : type === 'move' ? 'touchMove' : 'touchEnd',
    touchPoints: type === 'end' ? [] : [{ x: at.x, y: at.y }],
  });
}

/** Scales the page the spec's frame is in, as a pinch does; a spec that sets it sets it back to 1. */
export async function pageScale(factor: number): Promise<void> {
  await cdp().send('Emulation.setPageScaleFactor', { pageScaleFactor: factor });
}
