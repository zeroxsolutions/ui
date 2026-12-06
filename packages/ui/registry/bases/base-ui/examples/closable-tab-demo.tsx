'use client';

import { useState, type ReactNode } from 'react';

import {
  ClosableTab,
  ClosableTabCloseButton,
  ClosableTabList,
  ClosableTabTitle,
  ClosableTabTrigger,
} from '@/registry/bases/base-ui/components/navigation/closable-tab';
import { ItemActions, ItemContent } from '@/registry/bases/base-ui/ui/item';

const DIRTY = new Set(['page.tsx']);

/** A tab strip: a tab shows its document when picked, its X or Delete closes it, and page.tsx has unsaved changes. */
function ClosableTabDemo(): ReactNode {
  const [open, setOpen] = useState(['index.ts', 'page.tsx']);
  const [active, setActive] = useState<string | undefined>('index.ts');

  const close = (file: string): void => {
    const rest = open.filter((name) => name !== file);
    setOpen(rest);
    if (file === active) setActive(rest[0]);
  };

  return (
    <ClosableTabList aria-label="Open files">
      {open.map((file) => (
        <ClosableTab key={file} active={file === active} dirty={DIRTY.has(file)}>
          <ClosableTabTrigger onClick={() => setActive(file)}>
            <ItemContent>
              <ClosableTabTitle>{file}</ClosableTabTitle>
            </ItemContent>
          </ClosableTabTrigger>
          <ItemActions>
            <ClosableTabCloseButton aria-label={`Close ${file}`} onClick={() => close(file)} />
          </ItemActions>
        </ClosableTab>
      ))}
    </ClosableTabList>
  );
}

export { ClosableTabDemo };
