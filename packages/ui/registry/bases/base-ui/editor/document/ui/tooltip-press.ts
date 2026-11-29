import type { MouseEvent } from 'react';

/**
 * Keeps the focus and the selection where they are as a toolbar's tooltip is pressed: a toolbar's `onMouseDown`, which
 * hears the press on a tooltip drawn inside it through React, wherever the tooltip's portal puts it in the page. A
 * press on anything else is left to it.
 */
export function keepFocusFromTooltip(event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest('[data-slot=tooltip-content]')) event.preventDefault();
}
