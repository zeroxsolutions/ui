import type { ReactNode } from 'react';

import { Input } from '@/registry/bases/base-ui/ui/input';

/** An email field, a disabled field and a field marked invalid. */
function InputDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Input type="email" placeholder="you@example.com" aria-label="Email" />
      <Input placeholder="Disabled" disabled aria-label="Disabled" />
      <Input defaultValue="not-an-email" aria-invalid aria-label="Invalid email" />
    </div>
  );
}

export { InputDemo };
