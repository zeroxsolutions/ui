import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import {
  ClosableTab,
  ClosableTabCloseButton,
  ClosableTabTitle,
  ClosableTabTrigger,
} from '@/components/navigation/closable-tab';
import { ItemActions, ItemContent } from '@/components/ui/item';

const DIRTY = new Set(['page.tsx']);

/** A tab strip: pressing a tab shows its document, its X closes it, and page.tsx has unsaved changes. */
function ClosableTabDemo(): ReactNode {
  const [open, setOpen] = useState(['index.ts', 'page.tsx']);
  const [active, setActive] = useState<string | undefined>('index.ts');

  const close = (file: string): void => {
    const rest = open.filter((name) => name !== file);
    setOpen(rest);
    if (file === active) setActive(rest[0]);
  };

  return (
    <View role="tablist" aria-label="Open files" className="flex-row items-center gap-2">
      {open.map((file) => (
        <ClosableTab key={file} active={file === active} dirty={DIRTY.has(file)}>
          <ClosableTabTrigger onPress={() => setActive(file)}>
            <ItemContent>
              <ClosableTabTitle>{file}</ClosableTabTitle>
            </ItemContent>
          </ClosableTabTrigger>
          <ItemActions>
            <ClosableTabCloseButton aria-label={`Close ${file}`} onPress={() => close(file)} />
          </ItemActions>
        </ClosableTab>
      ))}
    </View>
  );
}

export { ClosableTabDemo };
