'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import type { ComponentProps, ReactNode } from 'react';

import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { useHydrated } from '@/registry/bases/base-ui/hooks/use-hydrated';
import { SunMoonIcon } from '@/registry/bases/base-ui/icons/lucide/sun-moon-icon';
import { useHost } from '@/registry/bases/base-ui/lib/host-provider';
import { Button } from '@/registry/bases/base-ui/ui/button';

/**
 * A button that switches the page between its light and dark theme through the host, which holds it; a caller's
 * `onClick` that prevents the default keeps the theme. It is disabled until the page has hydrated and the host knows
 * the theme, as a click before then would not know which to switch to. Its children are its name, `Toggle theme` when
 * it has none, kept for assistive technology. Its icon plays on hover or focus.
 */
function ModeSwitcher({
  children = 'Toggle theme',
  disabled = false,
  ...props
}: ComponentProps<typeof Button>): ReactNode {
  const { theme, setTheme } = useHost().useTheme();
  const known = useHydrated() && theme !== undefined;
  const icon = useAnimatedIcon();
  return (
    <Button
      data-slot="mode-switcher"
      variant="ghost"
      size="icon"
      disabled={disabled || !known}
      {...mergeProps<typeof Button>(icon.handlers, props)}
      onClick={(event) => {
        props.onClick?.(event);
        if (!event.defaultPrevented) setTheme(theme === 'dark' ? 'light' : 'dark');
      }}
    >
      <SunMoonIcon ref={icon.ref} aria-hidden />
      <span className="sr-only">{children}</span>
    </Button>
  );
}

export { ModeSwitcher };
