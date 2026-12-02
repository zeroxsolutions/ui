import type { ComponentPropsWithRef, ReactNode } from 'react';
import { View } from 'react-native';
import { cn } from '../../lib/utils';

/**
 * A dot that marks unsaved changes, such as on a tab. It is announced as an image named "Unsaved changes";
 * pass `aria-label` to name it in another language.
 */
function UnsavedIndicator({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return (
    <View
      accessible
      role="img"
      aria-label="Unsaved changes"
      className={cn('cn-unsaved-indicator shrink-0', className)}
      {...props}
    />
  );
}

export { UnsavedIndicator };
