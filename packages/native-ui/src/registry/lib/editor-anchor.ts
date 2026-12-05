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

export { anchorOf, rehung };
