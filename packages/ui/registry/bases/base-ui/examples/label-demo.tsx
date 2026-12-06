import type { ReactNode } from 'react';

import { Input } from '@/registry/bases/base-ui/ui/input';
import { Label } from '@/registry/bases/base-ui/ui/label';

/** An email field named by its label, which focuses the field when pressed. */
function LabelDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor="label-demo-email">Email</Label>
      <Input id="label-demo-email" type="email" placeholder="you@example.com" />
    </div>
  );
}

export { LabelDemo };
