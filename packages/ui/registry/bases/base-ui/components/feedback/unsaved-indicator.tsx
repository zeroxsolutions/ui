import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * A dot that marks unsaved changes, such as on a tab. It is announced as an image
 * named "Unsaved changes"; pass `aria-label` to name it in another language.
 */
function UnsavedIndicator({ className, ...props }: React.ComponentProps<'span'>): React.ReactNode {
  return (
    <span
      data-slot="unsaved-indicator"
      role="img"
      aria-label="Unsaved changes"
      className={cn('cn-unsaved-indicator shrink-0', className)}
      {...props}
    />
  );
}

export { UnsavedIndicator };
