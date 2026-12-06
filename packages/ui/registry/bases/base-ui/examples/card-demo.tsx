import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/registry/bases/base-ui/ui/card';

/** An invoice card with a header, content and a footer action, and a small card of a header alone. */
function CardDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Invoice 1042</CardTitle>
          <CardDescription>Due on the 30th</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Three line items, 480 USD.</p>
        </CardContent>
        <CardFooter>
          <Button>Pay</Button>
        </CardFooter>
      </Card>
      <Card size="sm">
        <CardHeader>
          <CardTitle>Small card</CardTitle>
          <CardDescription>Tighter spacing throughout</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

export { CardDemo };
