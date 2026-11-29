import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../../registry/bases/base-ui/lib/utils';

/**
 * A control's word beside its icon, for a control that may shrink: where the word does not fit it is out of sight as a
 * whole, never cut, and still names the control.
 */
function SiteLabel({ className, children, ...props }: ComponentProps<'span'>): ReactNode {
  return (
    <span data-slot="site-label" className={cn('flex h-lh min-w-0 flex-wrap overflow-hidden', className)} {...props}>
      {/* Holds the one line that shows: a word too wide to stand beside it wraps to the next. */}
      <span aria-hidden className="h-lh" />
      <span>{children}</span>
    </span>
  );
}

export { SiteLabel };
