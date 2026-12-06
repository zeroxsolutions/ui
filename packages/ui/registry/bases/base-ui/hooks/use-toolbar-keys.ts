'use client';

import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent, type RefObject } from 'react';

/** What a toolbar holds that takes the focus: a button, a link or a field, the toolbar's own or a host's. */
const TOOLBAR_CONTROL = 'button, a[href], input:not([type=hidden]), select, textarea';

/** The inputs that are pressed or toggled, whose arrow keys are free for the toolbar. */
const TOOLBAR_PRESSED_INPUT = 'input:is([type=button], [type=submit], [type=reset], [type=checkbox], [type=radio])';

/**
 * The toolbar's enabled controls, a host's own included, in document order. A control hidden from assistive tech,
 * such as the input a combobox keeps for its form value, is no stop.
 */
function toolbarControls(toolbar: HTMLElement | null): HTMLElement[] {
  return [...(toolbar?.querySelectorAll<HTMLElement>(TOOLBAR_CONTROL) ?? [])].filter(
    (control) => !control.matches(':disabled') && control.closest('[aria-hidden=true]') === null,
  );
}

/** Whether `control` moves its caret or its value with the arrow keys, Home and End, which the toolbar leaves it. */
function toolbarControlTakesArrows(control: HTMLElement): boolean {
  return control.matches('textarea') || (control.matches('input') && !control.matches(TOOLBAR_PRESSED_INPUT));
}

const TOOLBAR_STEPS: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/** What makes the element `toolbar` holds a toolbar of one Tab stop. */
interface ToolbarKeys {
  /** The handlers the toolbar's element takes. */
  handlers: {
    onFocus(event: FocusEvent<HTMLElement>): void;
    onKeyDown(event: KeyboardEvent<HTMLElement>): void;
  };
  /** Moves the focus to the control focused last, or the first; false where the toolbar draws none. */
  enter(): boolean;
}

/**
 * One Tab stop, the control focused last, with the arrow keys, Home and End moving between the enabled buttons,
 * links and fields inside `toolbar` (WAI-ARIA APG, Toolbar); a text field or a slider keeps those keys for itself. A key a control's own group already moved on, by calling
 * `preventDefault`, is the group's. The element takes `role="toolbar"` and a name of its own.
 */
function useToolbarKeys(toolbar: RefObject<HTMLElement | null>): ToolbarKeys {
  const current = useRef(0);
  const rove = (index: number): HTMLElement[] => {
    const controls = toolbarControls(toolbar.current);
    current.current = Math.max(0, Math.min(index, controls.length - 1));
    controls.forEach((control, at) => {
      control.tabIndex = at === current.current ? 0 : -1;
    });
    return controls;
  };
  // The controls are the host's as well as the toolbar's, so the tab order is set on the DOM after each render.
  useLayoutEffect(() => {
    rove(current.current);
  });
  return {
    handlers: {
      onFocus: (event) => {
        const index = toolbarControls(toolbar.current).indexOf(event.target as HTMLElement);
        if (index >= 0) rove(index);
      },
      onKeyDown: (event) => {
        // Shift, Ctrl, Alt and Meta with these keys are the platform's or the page's, not the toolbar's.
        if (event.defaultPrevented || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
        const step = TOOLBAR_STEPS[event.key];
        const controls = toolbarControls(toolbar.current);
        // A popup a control opened is a React child, so its keys arrive here too; they are its own.
        const index = controls.indexOf(event.target as HTMLElement);
        if (!step || index < 0 || toolbarControlTakesArrows(controls[index])) return;
        event.preventDefault();
        rove(step(index, controls.length))[current.current]?.focus();
      },
    },
    enter: () => {
      const control = rove(current.current)[current.current];
      control?.focus();
      return control !== undefined;
    },
  };
}

export { useToolbarKeys };
export type { ToolbarKeys };
