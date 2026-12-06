import { Command } from 'lucide-react';
import type { ReactNode } from 'react';

import { Kbd, KbdGroup } from '@/registry/bases/base-ui/ui/kbd';

/** A three-key shortcut, and a two-key one inside a sentence. */
function KbdDemo(): ReactNode {
  return (
    <div className="flex flex-col gap-4">
      <KbdGroup>
        <Kbd>
          <Command />
        </Kbd>
        <Kbd>Shift</Kbd>
        <Kbd>P</Kbd>
      </KbdGroup>
      <p className="text-muted-foreground flex items-center gap-1 text-sm">
        Press
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <span>+</span>
          <Kbd>B</Kbd>
        </KbdGroup>
        to bold the selection.
      </p>
    </div>
  );
}

export { KbdDemo };
