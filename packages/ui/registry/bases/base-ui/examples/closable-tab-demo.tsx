import type { ReactNode } from 'react';

import {
  ClosableTab,
  ClosableTabCloseButton,
  ClosableTabTitle,
} from '@/registry/bases/base-ui/components/navigation/closable-tab';
import { ItemActions, ItemContent } from '@/registry/bases/base-ui/ui/item';

/** A tab strip: the active tab, and one with unsaved changes. */
function ClosableTabDemo(): ReactNode {
  return (
    <div className="flex items-center gap-2">
      <ClosableTab active>
        <ItemContent>
          <ClosableTabTitle>index.ts</ClosableTabTitle>
        </ItemContent>
        <ItemActions>
          <ClosableTabCloseButton aria-label="Close index.ts" />
        </ItemActions>
      </ClosableTab>
      <ClosableTab dirty>
        <ItemContent>
          <ClosableTabTitle>page.tsx</ClosableTabTitle>
        </ItemContent>
        <ItemActions>
          <ClosableTabCloseButton aria-label="Close page.tsx" />
        </ItemActions>
      </ClosableTab>
    </div>
  );
}

export { ClosableTabDemo };
