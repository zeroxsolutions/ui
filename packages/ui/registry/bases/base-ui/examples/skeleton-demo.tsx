import type { ReactNode } from 'react';

import { Skeleton } from '@/registry/bases/base-ui/ui/skeleton';

/** A square avatar placeholder beside two lines of text placeholder. */
function SkeletonDemo(): ReactNode {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="size-12" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}

export { SkeletonDemo };
