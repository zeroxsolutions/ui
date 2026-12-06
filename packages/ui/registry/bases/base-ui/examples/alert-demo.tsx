import { CircleAlert, CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/registry/bases/base-ui/ui/alert';
import { Button } from '@/registry/bases/base-ui/ui/button';

/** A saved notice with an icon, a destructive payment failure, and an update notice with an action. */
function AlertDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Alert>
        <CircleCheck />
        <AlertTitle>Changes saved</AlertTitle>
        <AlertDescription>Your profile is up to date on every device.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Payment failed</AlertTitle>
        <AlertDescription>Your card was declined. Update it to keep your plan.</AlertDescription>
      </Alert>
      <Alert>
        <AlertTitle>Update ready</AlertTitle>
        <AlertDescription>Restart to finish installing.</AlertDescription>
        <AlertAction>
          <Button size="xs" variant="outline">
            Restart
          </Button>
        </AlertAction>
      </Alert>
    </div>
  );
}

export { AlertDemo };
