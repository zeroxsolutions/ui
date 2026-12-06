import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';

/** How long a finger rests on the grip before it picks the block up, the long press of iOS and Android. */
const LONG_PRESS_MS = 500;

/** How far a finger may drift and still be resting: during the press, and before a release lands the block. */
const TOUCH_SLOP_PX = 10;

/** The elements and the editor a long-press move of a block works on. */
interface TouchDragTarget {
  /** The grip beside the block, which the press lands on. */
  grip: HTMLElement;
  /** The content's own element, which carries `data-dragging` while a block is held. */
  content: HTMLElement;
  /** The editable text, where the held block is dropped. */
  text: HTMLElement;
  editor: IEditor;
}

/**
 * Where a block released at `y` is dropped: the start of the top-level block under it when `y` is in its upper half,
 * else its end. The finger itself sits in the grip's gutter, where the text has no position, and the editor's drop
 * puts a block before or after the one it lands in by which half of its text the drop is in.
 */
function dropPointOf(text: HTMLElement, y: number): { x: number; y: number } | null {
  const blocks = Array.from(text.children).filter((child) => child.getBoundingClientRect().height > 0);
  const block = blocks.find((child) => y <= child.getBoundingClientRect().bottom) ?? blocks.at(-1);
  if (!block) return null;
  const box = text.getBoundingClientRect();
  const rect = block.getBoundingClientRect();
  return y < rect.top + rect.height / 2
    ? { x: box.left + 1, y: rect.top + 1 }
    : { x: box.right - 1, y: rect.bottom - 1 };
}

/**
 * Lets a finger move the block beside `grip`, where touch raises no HTML5 drag. A press held still on the grip for
 * `LONG_PRESS_MS` picks the block up and marks `content` with `data-dragging`; the release lands it where the finger
 * is, as one undo step, through the editor's own drop. A press that drifts or lifts first is left to the grip's
 * click, which opens the block menu. Nothing is picked up in a read-only editor, or where the block menu could move
 * the block neither up nor down, as under locked structure.
 * @returns a function that removes the listeners and puts down a block still held
 */
function attachTouchDrag({ grip, content, text, editor }: TouchDragTarget): () => void {
  let pressed: { id: number; x: number; y: number; timer: ReturnType<typeof setTimeout> } | null = null;
  let held: { id: number; x: number; y: number; data: DataTransfer; travelled: boolean } | null = null;

  const putDown = () => {
    if (pressed) clearTimeout(pressed.timer);
    pressed = null;
    if (held) {
      editor.run('endBlockDrag');
      content.removeAttribute('data-dragging');
      held = null;
    }
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', putDown);
  };

  const pickUp = () => {
    const press = pressed;
    pressed = null;
    if (!press || !editor.isEditable()) return putDown();
    const at = { x: press.x, y: press.y };
    if (!editor.run('selectBlockAt', { ...at, grip: true })) return putDown();
    if (!editor.can('moveBlock', { direction: 'up' }) && !editor.can('moveBlock', { direction: 'down' })) {
      return putDown();
    }
    const data = new DataTransfer();
    if (!editor.run('dragBlockAt', { ...at, data })) return putDown();
    held = { id: press.id, ...at, data, travelled: false };
    content.setAttribute('data-dragging', '');
  };

  // The finger may leave the grip as it moves, and the extension hides the grip from the pointer, so the moves and
  // the release are heard on the document.
  const onMove = (event: PointerEvent) => {
    if (pressed?.id === event.pointerId) {
      if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > TOUCH_SLOP_PX) putDown();
      return;
    }
    if (held?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - held.x, event.clientY - held.y) > TOUCH_SLOP_PX) held.travelled = true;
    if (held.travelled) {
      held.x = event.clientX;
      held.y = event.clientY;
    }
  };

  const onUp = (event: PointerEvent) => {
    if (held?.id === event.pointerId && held.travelled) {
      const at = dropPointOf(text, held.y);
      if (at) {
        text.dispatchEvent(
          new DragEvent('drop', {
            bubbles: true,
            cancelable: true,
            clientX: at.x,
            clientY: at.y,
            dataTransfer: held.data,
          }),
        );
      }
    }
    if (held?.id === event.pointerId || pressed?.id === event.pointerId) putDown();
  };

  const onPress = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    putDown();
    pressed = { id: event.pointerId, x: event.clientX, y: event.clientY, timer: setTimeout(pickUp, LONG_PRESS_MS) };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', putDown);
  };

  // A long press raises the context menu on Android and in Chromium.
  const onContextMenu = (event: Event) => {
    if (pressed || held) event.preventDefault();
  };

  grip.addEventListener('pointerdown', onPress);
  grip.addEventListener('contextmenu', onContextMenu);
  return () => {
    putDown();
    grip.removeEventListener('pointerdown', onPress);
    grip.removeEventListener('contextmenu', onContextMenu);
  };
}

export { attachTouchDrag };
export type { TouchDragTarget };
