import type { LayoutRectangle } from 'react-native';
import type { ContentRect } from '@/components/editor/web/editor/native/protocol';

/**
 * Where a box the content reports, such as the word a `link` request names, sits in the window: `rect` is in the
 * WebView's coordinates, and `content` is the WebView's layout in the window's, as `measureInWindow` reports it.
 */
function anchorOf(rect: ContentRect, content: LayoutRectangle): ContentRect {
  return { x: content.x + rect.x, y: content.y + rect.y, width: rect.width, height: rect.height };
}

export { anchorOf };
