'use client';

import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { Toaster, toast } from '@/registry/bases/base-ui/ui/toast';

function toastDemoShowWithAction(): void {
  const id = toast.add({
    title: 'Event created',
    description: 'You can undo this action.',
    actionProps: {
      children: 'Undo',
      onClick() {
        toast.close(id);
        toast.add({ description: 'Event creation undone.' });
      },
    },
  });
}

function toastDemoShowPromise(): void {
  void toast.promise(
    new Promise<{ name: string }>((resolve) => {
      setTimeout(() => resolve({ name: 'Event' }), 2000);
    }),
    {
      loading: 'Creating event...',
      success: (data) => `${data.name} created.`,
      error: 'Could not create event.',
    },
  );
}

/** Three buttons raising a toast: one with a description, one with an undo action, and one tracking a promise. */
function ToastDemo(): ReactNode {
  return (
    <Toaster>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => toast.add({ title: 'Event created', description: 'Sunday, December 3 at 9:00 AM' })}
        >
          Show Toast
        </Button>
        <Button variant="outline" onClick={toastDemoShowWithAction}>
          With Action
        </Button>
        <Button variant="outline" onClick={toastDemoShowPromise}>
          Create Event
        </Button>
      </div>
    </Toaster>
  );
}

export { ToastDemo };
