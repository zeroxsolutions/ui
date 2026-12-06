import { ArrowRight, Plus } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';

/** Every variant of a button in one row, then its sizes, an icon button and a disabled button in another. */
function ButtonDemo(): ReactNode {
  return (
    <div className="flex flex-col items-start gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button>Continue</Button>
        <Button variant="outline">
          <Plus data-icon="inline-start" />
          Add
        </Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
        <Button variant="link">Link</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="xs">Extra small</Button>
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" variant="outline" aria-label="Next">
          <ArrowRight />
        </Button>
        <Button disabled>Disabled</Button>
      </div>
    </div>
  );
}

export { ButtonDemo };
