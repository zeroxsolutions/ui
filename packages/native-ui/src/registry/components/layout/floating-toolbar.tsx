import type { ComponentPropsWithRef, ReactNode } from 'react';
import { View } from 'react-native';
import { cn } from '../../lib/utils';

/** A bar of tools named by the host, as a group with no name is not told apart from another. */
type FloatingToolbarProps = ComponentPropsWithRef<typeof View> &
  ({ 'aria-label': string } | { 'aria-labelledby': string } | { accessibilityLabel: string });

/**
 * The floating tool palette of an editor canvas: a bar, drawn as the style draws one that floats,
 * around the tools the caller composes. It is a `group`, named by the `aria-label`, `aria-labelledby` or
 * `accessibilityLabel` a host gives it. Each tool is a Tab stop of its
 * own: a View cannot find the tools inside it, so it takes no arrow keys and claims no `toolbar` role. Placement,
 * such as `absolute bottom-3 self-center z-20`, is the caller's `className`.
 */
function FloatingToolbar({ className, ...props }: FloatingToolbarProps): ReactNode {
  return <View role="group" className={cn('cn-floating-toolbar flex-row items-center', className)} {...props} />;
}

export { FloatingToolbar };
export type { FloatingToolbarProps };
