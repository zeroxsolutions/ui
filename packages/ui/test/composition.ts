import { cdp } from 'vitest/browser';

/** Text an input method is composing at the caret, carried out by the browser's own input method events. */
export async function compose(text: string): Promise<void> {
  await cdp().send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
}

/** Commits `text` in place of what is being composed. */
export async function commitComposition(text: string): Promise<void> {
  await cdp().send('Input.insertText', { text });
}

/**
 * An Enter keydown the browser sends under `keyCode`, 229 being the one a key an input method took carries. Answers
 * what the page read off it.
 */
export async function pressEnter(keyCode: 13 | 229): Promise<Pick<KeyboardEvent, 'isComposing' | 'keyCode'>> {
  const read = new Promise<KeyboardEvent>((done) =>
    window.addEventListener('keydown', done, { capture: true, once: true }),
  );
  const key = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: keyCode };
  await cdp().send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key });
  await cdp().send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
  const event = await read;
  return { isComposing: event.isComposing, keyCode: event.keyCode };
}
