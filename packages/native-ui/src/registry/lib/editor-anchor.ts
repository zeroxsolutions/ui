import { useRef, type RefCallback } from 'react';
import type { LayoutRectangle, View } from 'react-native';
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

/** What a toolbar's keys are drawn with by `usePanelKeys`, and what they call. */
interface PanelKeys<Name extends string> {
  /** The ref of the key that opens `panel`, wherever its toolbar is drawn. */
  refOf(panel: Name): RefCallback<View>;
  /** Called as the key that opens `panel` is pressed. */
  press(panel: Name): void;
  /** Called as the key that opens `panel` is laid out. */
  laidOut(panel: Name): void;
}

/**
 * The keys of an editor's toolbar that open panels, each measured in the window wherever the toolbar stands now:
 * a press calls `open` with the key's box, and a key laid out again calls `rehang` with it, as its toolbar moves
 * between the keyboard's dock and its place above the editor. The two places are two toolbars, and a measure answers
 * a frame after it is asked for, so the key asked about may be gone by then; its answer is dropped. A press whose key
 * left opens its panel at the key that took its place, once one is laid out. A press while no key has a view opens
 * its panel with no anchor.
 */
function usePanelKeys<Name extends string>(handlers: {
  open(panel: Name, anchor: ContentRect | null): void;
  rehang(panel: Name, anchor: ContentRect): void;
}): PanelKeys<Name> {
  const latest = useRef(handlers);
  latest.current = handlers;
  const keys = useRef<PanelKeys<Name> | null>(null);
  if (keys.current === null) {
    const drawn = new Map<Name, View>();
    const refs = new Map<Name, RefCallback<View>>();
    // A panel whose key left between the press and the measure's answer.
    let pressed: Name | null = null;
    const measure = (panel: Name, answer: (anchor: ContentRect) => void, gone: () => void = () => undefined) => {
      const view = drawn.get(panel);
      view?.measureInWindow((x, y, width, height) => {
        if (drawn.get(panel) === view) answer({ x, y, width, height });
        else gone();
      });
    };
    keys.current = {
      refOf: (panel) => {
        let ref = refs.get(panel);
        if (ref === undefined) {
          ref = (view) => {
            if (view === null) return;
            drawn.set(panel, view);
            return () => {
              if (drawn.get(panel) === view) drawn.delete(panel);
            };
          };
          refs.set(panel, ref);
        }
        return ref;
      },
      press: (panel) => {
        pressed = null;
        if (!drawn.has(panel)) {
          latest.current.open(panel, null);
          return;
        }
        const follow = (): void => {
          if (!drawn.has(panel)) {
            pressed = panel;
            return;
          }
          measure(panel, (anchor) => latest.current.open(panel, anchor), follow);
        };
        follow();
      },
      laidOut: (panel) =>
        measure(panel, (anchor) => {
          if (pressed !== panel) {
            latest.current.rehang(panel, anchor);
            return;
          }
          pressed = null;
          latest.current.open(panel, anchor);
        }),
    };
  }
  return keys.current;
}

export { anchorOf, popoverPlacement, rehung, usePanelKeys };
export type { PanelKeys, PopoverPlacement };
