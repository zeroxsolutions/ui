'use client';

import { isValidElement, useRef } from 'react';
import type { ComponentType, ReactNode, Ref } from 'react';
import {
  useAnimatedActive,
  usePlayWhile,
  type AnimatedIconHandle,
  type AnimatedIconHandlers,
} from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { cva } from 'class-variance-authority';
import { cn } from '@/registry/bases/base-ui/lib/utils';

/** An animated icon component: a ref to its handle, and nothing else the chrome needs from it. */
type AnimatedIconComponent = ComponentType<{
  className?: string;
  'aria-hidden'?: boolean;
  ref?: Ref<AnimatedIconHandle>;
}>;

// A function component or a forwardRef / memo object; an element or text is neither.
function isComponent(icon: unknown): icon is AnimatedIconComponent {
  return (
    typeof icon === 'function' ||
    (typeof icon === 'object' && icon !== null && !isValidElement(icon) && '$$typeof' in icon)
  );
}

interface ChromeIconProps {
  /** An animated icon component, or any node, which renders as given. */
  icon: unknown;
  className?: string;
  /** True while the item holds the pointer, the focus or the menu's highlight. */
  active: boolean;
  /**
   * Drawn at the style's icon size for a menu row, `menu`, or for a toolbar's toggle, `toolbar`, whatever its
   * control's own rule draws: a small toggle or button would draw it smaller than the style's toggles do. Unset,
   * the control sizes the svg as it sizes a lucide element.
   */
  sized?: ChromeIconSize;
}

/** Where a chrome icon sits, which decides the style's size for it. */
type ChromeIconSize = 'menu' | 'toolbar';

const chromeIconVariants = cva('', {
  variants: { sized: { menu: 'cn-editor-icon', toolbar: 'cn-editor-toolbar-icon' } },
});

/**
 * The icon of a menu row or a toolbar button. A component renders with a ref and
 * plays while `active` is true; a node is the feature's own markup and renders
 * as given.
 */
function ChromeIcon({ icon, className, active, sized }: ChromeIconProps): ReactNode {
  const handle = useRef<AnimatedIconHandle>(null);
  usePlayWhile(handle, active, { playOnFirstDraw: true });

  if (icon == null || typeof icon === 'boolean') return null;
  if (isComponent(icon)) {
    const Icon = icon;
    return <Icon ref={handle} aria-hidden className={cn(chromeIconVariants({ sized }), className)} />;
  }
  return icon as ReactNode;
}

type ChromeActiveHandlers = AnimatedIconHandlers;

/** The pointer-over and focus of one control, as the `active` of the icon inside it. */
const useChromeActive = useAnimatedActive;

export { ChromeIcon, useChromeActive };
export type { AnimatedIconComponent, AnimatedIconHandle, ChromeActiveHandlers, ChromeIconProps, ChromeIconSize };
