'use client';

import { ChevronsUpDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/registry/bases/base-ui/ui/collapsible';
import { Item, ItemContent, ItemTitle } from '@/registry/bases/base-ui/ui/item';

/** A list of starred repositories that shows its first one, and the other two when opened. */
function CollapsibleDemo(): ReactNode {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="w-full max-w-sm">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4 px-4">
          <span className="text-sm font-semibold">@peduarte starred 3 repositories</span>
          <CollapsibleTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Toggle" />}>
            <ChevronsUpDown />
          </CollapsibleTrigger>
        </div>
        <Item variant="outline" size="sm">
          <ItemContent>
            <ItemTitle>@radix-ui/primitives</ItemTitle>
          </ItemContent>
        </Item>
        <CollapsibleContent>
          <div className="flex flex-col gap-2">
            <Item variant="outline" size="sm">
              <ItemContent>
                <ItemTitle>@radix-ui/colors</ItemTitle>
              </ItemContent>
            </Item>
            <Item variant="outline" size="sm">
              <ItemContent>
                <ItemTitle>@stitches/react</ItemTitle>
              </ItemContent>
            </Item>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export { CollapsibleDemo };
