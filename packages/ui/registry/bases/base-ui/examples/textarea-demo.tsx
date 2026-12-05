import type { ReactNode } from 'react';

import { Textarea } from '@/registry/bases/base-ui/ui/textarea';

/** A notes field, and one marked invalid. */
function TextareaDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Textarea placeholder="Tell us more" aria-label="Notes" />
      <Textarea defaultValue="Too short" aria-invalid aria-label="Invalid notes" />
    </div>
  );
}

export { TextareaDemo };
