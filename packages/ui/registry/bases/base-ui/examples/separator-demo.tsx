import type { ReactNode } from 'react';

import { Separator } from '@/registry/bases/base-ui/ui/separator';

/** A heading over a horizontal rule, and three links split by vertical rules. */
function SeparatorDemo(): ReactNode {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-medium">Account</p>
      <Separator />
      <div className="flex h-6 items-center gap-3">
        <span>Profile</span>
        <Separator orientation="vertical" />
        <span>Billing</span>
        <Separator orientation="vertical" />
        <span>Security</span>
      </div>
    </div>
  );
}

export { SeparatorDemo };
