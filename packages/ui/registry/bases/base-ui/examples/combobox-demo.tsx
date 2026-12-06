'use client';

import type { ReactNode } from 'react';

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '@/registry/bases/base-ui/ui/combobox';

const FRAMEWORKS = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro'];

/** One framework picked by typing, then any number of them as removable chips. */
function ComboboxDemo(): ReactNode {
  const anchor = useComboboxAnchor();

  return (
    <div className="flex flex-col gap-6">
      <Combobox items={FRAMEWORKS}>
        <ComboboxInput placeholder="Select a framework" aria-label="Framework" showClear />
        <ComboboxContent>
          <ComboboxEmpty>No items found.</ComboboxEmpty>
          <ComboboxList>
            {(framework: string) => (
              <ComboboxItem key={framework} value={framework}>
                {framework}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox multiple items={FRAMEWORKS} defaultValue={['Next.js']}>
        <ComboboxChips ref={anchor}>
          <ComboboxValue>
            {(values: string[]) => values.map((value) => <ComboboxChip key={value}>{value}</ComboboxChip>)}
          </ComboboxValue>
          <ComboboxChipsInput aria-label="Frameworks" placeholder="Add framework" />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>No items found.</ComboboxEmpty>
          <ComboboxList>
            {(framework: string) => (
              <ComboboxItem key={framework} value={framework}>
                {framework}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}

export { ComboboxDemo };
