import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { Spinner } from '@/registry/bases/base-ui/ui/spinner';

/** Two spinners named for what they wait on, and one inside a disabled submit button. */
function SpinnerDemo(): ReactNode {
  return (
    <div className="flex items-center gap-4">
      <Spinner aria-label="Saving" />
      <Spinner aria-label="Loading" />
      <Button disabled>
        <Spinner aria-label="Submitting" />
        Submitting
      </Button>
    </div>
  );
}

export { SpinnerDemo };
