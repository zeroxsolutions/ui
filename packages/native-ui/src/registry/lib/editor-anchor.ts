import type { LayoutRectangle } from 'react-native';
import type { ContentRect } from '@/components/editor/web/editor/native/protocol';

/**
 * Where a box the content reports, such as the word a `link` request names, sits in the window: `rect` is in the
 * WebView's coordinates, and `content` is the WebView's layout in the window's, as `measureInWindow` reports it.
 */
function anchorOf(rect: ContentRect, content: LayoutRectangle): ContentRect {
  return { x: content.x + rect.x, y: content.y + rect.y, width: rect.width, height: rect.height };
}

/**
 * `open` hung from `anchor` where it is the panel `name`, whose key was measured again; any other panel, or none,
 * as it is. A toolbar moves as a panel it opened takes the focus, off the keyboard's dock and back above the
 * editor, so its key re-hangs the panel from where it stands once laid out again.
 */
function rehung<Open extends { name: string; anchor: ContentRect | null }>(
  open: Open | null,
  name: string,
  anchor: ContentRect,
): Open | null {
  if (open === null || open.name !== name) return open;
  const at = open.anchor;
  if (at !== null && at.x === anchor.x && at.y === anchor.y && at.width === anchor.width && at.height === anchor.height)
    return open;
  return { ...open, anchor };
}

/** How far a popover hangs off its anchor, as `PopoverContent` places it. */
const POPOVER_GAP = 4;

/** How far a popover keeps from the window's edges. */
const POPOVER_WINDOW_INSET = 8;

/** Where a popover opens off its anchor, and the tallest it may be drawn there. */
interface PopoverPlacement {
  side: 'top' | 'bottom';
  maxHeight: number;
}

/**
 * Where a popover `height` tall opens off `anchor` in `window`: below where it fits, else above where it fits, else
 * on the side with more room. Its height is capped to the room on that side, keeping the window's inset, so it
 * stays inside the window. A popover not yet measured, `height` null, opens below.
 */
function popoverPlacement(
  anchor: ContentRect,
  window: { width: number; height: number },
  height: number | null,
): PopoverPlacement {
  const below = Math.max(window.height - POPOVER_WINDOW_INSET - (anchor.y + anchor.height + POPOVER_GAP), 0);
  const above = Math.max(anchor.y - POPOVER_GAP - POPOVER_WINDOW_INSET, 0);
  const side = height === null || height <= below || (height > above && below >= above) ? 'bottom' : 'top';
  return { side, maxHeight: side === 'bottom' ? below : above };
}

export { anchorOf, popoverPlacement, rehung };
export type { PopoverPlacement };
