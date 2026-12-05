import { BadgeCheck } from 'lucide-react';
import type { ReactNode } from 'react';

import { Badge } from '@/registry/bases/base-ui/ui/badge';

/** One badge of each variant, the outline one led by an icon. */
function BadgeDemo(): ReactNode {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge>Default</Badge>
      <Badge variant="secondary">New</Badge>
      <Badge variant="destructive">Overdue</Badge>
      <Badge variant="outline">
        <BadgeCheck />
        Verified
      </Badge>
      <Badge variant="ghost">Ghost</Badge>
      <Badge variant="link">Link</Badge>
    </div>
  );
}

export { BadgeDemo };
