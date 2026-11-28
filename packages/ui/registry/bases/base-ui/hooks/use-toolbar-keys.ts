import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent, type RefObject } from 'react';

/** The toolbar's enabled controls, a host's own buttons included, in document order. */
function toolbarControls(toolbar: HTMLElement | null): HTMLElement[] {
  return [...(toolbar?.querySelectorAll<HTMLElement>('button') ?? [])].filter(
    (control) => !control.matches(':disabled'),
  );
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
 * One Tab stop, the control focused last, with the arrow keys, Home and End moving between the enabled buttons
 * inside `toolbar` (WAI-ARIA APG, Toolbar). A key a control's own group already moved on, by calling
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
        if (!step || index < 0) return;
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
