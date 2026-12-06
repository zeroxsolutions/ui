import { Check, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/** Three lucide icons, each at its own size and in its own colour. */
function IconDemo(): ReactNode {
  return (
    <div className="flex items-center gap-4">
      <Check className="text-primary size-5" />
      <Info className="text-muted-foreground size-6" />
      <TriangleAlert className="text-destructive size-8" />
    </div>
  );
}

export { IconDemo };
