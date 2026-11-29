'use client';

import { useCallback, useRef, type ComponentProps, type ReactNode } from 'react';

import { useToolbarKeys } from '@/registry/bases/base-ui/hooks/use-toolbar-keys';
import { cn } from '@/registry/bases/base-ui/lib/utils';

/** A bar of tools named by the host, as a toolbar with no name is not told apart from another. */
type FloatingToolbarProps = ComponentProps<'div'> & ({ 'aria-label': string } | { 'aria-labelledby': string });

/**
 * The floating tool palette of an editor canvas: a rounded, blurred card-colour
 * bar with a hairline ring and a shadow, around the tools the caller composes.
 * It is a `toolbar`, named by the `aria-label` or `aria-labelledby` a host
 * gives it. It is one Tab stop, the tool
 * focused last; the Left and Right arrows, Home and End move between its
 * enabled buttons, and a caller's `onKeyDown` that prevents the default keeps
 * the key from it. Placement (for example
 * `absolute bottom-3 left-1/2 -translate-x-1/2 z-20`) is the caller's
 * `className`. `pointer-events-auto` keeps it clickable inside a
 * `pointer-events-none` canvas overlay.
 */
function FloatingToolbar({ className, ref, onFocus, onKeyDown, ...props }: FloatingToolbarProps): ReactNode {
  const toolbar = useRef<HTMLDivElement>(null);
  const { handlers } = useToolbarKeys(toolbar);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      toolbar.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );
  return (
    <div
      data-slot="floating-toolbar"
      role="toolbar"
      className={cn(
        'cn-floating-toolbar bg-card/95 pointer-events-auto flex flex-row items-center gap-0.5 px-1.5 py-1 ring-1 backdrop-blur-sm',
        className,
      )}
      {...props}
      ref={attach}
      onFocus={(event) => {
        onFocus?.(event);
        handlers.onFocus(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        handlers.onKeyDown(event);
      }}
    />
  );
}

export { FloatingToolbar };
export type { FloatingToolbarProps };
