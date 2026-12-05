import { anchorOf, popoverPlacement } from './editor-anchor';

describe('anchorOf', () => {
  it("offsets a request's rect by the content's layout", () => {
    const word = { x: 12, y: 40, width: 30, height: 18 };
    const content = { x: 16, y: 220, width: 343, height: 400 };

    expect(anchorOf(word, content)).toEqual({ x: 28, y: 260, width: 30, height: 18 });
  });
});

describe('popoverPlacement', () => {
  /** A tablet's window in landscape. */
  const TABLET = { width: 1024, height: 768 };
  /** The Block type key under the document's toolbar on that tablet, as the visual suite found it. */
  const KEY = { x: 366, y: 329, width: 32, height: 32 };
  /** The Block type panel's own height. */
  const BLOCK_TYPE_PANEL = 466;

  /** The box `placement` gives a panel `height` tall at `anchor`, in the window. */
  function placedBox(anchor: typeof KEY, height: number) {
    const { side, maxHeight } = popoverPlacement(anchor, TABLET, height);
    const drawn = Math.min(height, maxHeight);
    const top = side === 'bottom' ? anchor.y + anchor.height + 4 : anchor.y - 4 - drawn;
    return { top, bottom: top + drawn };
  }

  it('keeps a panel that fits neither below nor above its key inside a 1024x768 window, on the roomier side', () => {
    const box = placedBox(KEY, BLOCK_TYPE_PANEL);

    expect(popoverPlacement(KEY, TABLET, BLOCK_TYPE_PANEL).side).toBe('bottom');
    expect(box.top).toBeGreaterThanOrEqual(8);
    expect(box.bottom).toBeLessThanOrEqual(TABLET.height - 8);
  });

  it('opens above a key low in the window when the panel fits there', () => {
    const low = { ...KEY, y: 700 };

    expect(popoverPlacement(low, TABLET, 300)).toEqual({ side: 'top', maxHeight: 700 - 4 - 8 });
  });

  it('opens below a key with room for the panel, capped to that room', () => {
    expect(popoverPlacement(KEY, TABLET, 200)).toEqual({ side: 'bottom', maxHeight: 768 - 8 - (329 + 32 + 4) });
  });

  it('opens below, capped, while the panel is not yet measured', () => {
    expect(popoverPlacement(KEY, TABLET, null).side).toBe('bottom');
  });

  it("caps a panel above a key in the window's lower half to the room above", () => {
    const lowish = { ...KEY, y: 500 };
    const box = placedBox(lowish, BLOCK_TYPE_PANEL + 100);

    expect(popoverPlacement(lowish, TABLET, BLOCK_TYPE_PANEL + 100).side).toBe('top');
    expect(box.top).toBeGreaterThanOrEqual(8);
  });
});
