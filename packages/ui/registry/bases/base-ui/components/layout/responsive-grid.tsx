import * as React from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * A grid of its children: one column, two from `sm` and three from `lg`.
 *
 *   <ResponsiveGrid>
 *     <Card>{first}</Card>
 *     <Card>{second}</Card>
 *   </ResponsiveGrid>
 */
function ResponsiveGrid({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return (
    <div
      data-slot="responsive-grid"
      className={cn('cn-responsive-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', className)}
      {...props}
    />
  );
}

export { ResponsiveGrid };
