'use client';

import type { ReactNode } from 'react';
import { ChromeIcon, useChromeActive, type ChromeActiveHandlers, type ChromeIconSize } from './chrome-icon';

interface ChromeControlProps {
  icon: unknown;
  /** Rendered in place of the icon when the item has none. */
  fallback?: ReactNode;
  /** Draws the icon at the style's size for where it sits, as `ChromeIcon`'s `sized` does. */
  iconSized?: ChromeIconSize;
  /** Renders the control with the handlers that start its icon, and the icon as children. */
  render: (props: ChromeActiveHandlers & { children: ReactNode }) => ReactNode;
}

/** A control whose icon starts on pointer enter and focus and stops on leave and blur. */
function ChromeControl({ icon, fallback, iconSized, render }: ChromeControlProps): ReactNode {
  const { active, handlers } = useChromeActive();
  const node = icon == null ? fallback : <ChromeIcon icon={icon} sized={iconSized} active={active} />;
  return render({ ...handlers, children: node });
}

export { ChromeControl };
export type { ChromeControlProps };
