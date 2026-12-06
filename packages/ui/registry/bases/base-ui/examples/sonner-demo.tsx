'use client';

import type { ReactNode } from 'react';
import { toast } from 'sonner';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { Toaster } from '@/registry/bases/base-ui/ui/sonner';

/** Five buttons, each raising a kind of toast: plain, with a description and an undo, success, error and a promise. */
function SonnerDemo(): ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      <Toaster />
      <Button variant="outline" onClick={() => toast('Event has been created')}>
        Show Toast
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast('Event has been created', {
            description: 'Monday, January 3rd at 6:00pm',
            action: { label: 'Undo', onClick: () => toast('Event removed') },
          })
        }
      >
        With Description
      </Button>
      <Button variant="outline" onClick={() => toast.success('Event has been created')}>
        Success
      </Button>
      <Button variant="outline" onClick={() => toast.error('Event could not be created')}>
        Error
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(new Promise<string>((resolve) => setTimeout(() => resolve('Event'), 2000)), {
            loading: 'Creating event...',
            success: (name: string) => `${name} has been created`,
            error: 'Event could not be created',
          })
        }
      >
        Promise
      </Button>
    </div>
  );
}

export { SonnerDemo };
