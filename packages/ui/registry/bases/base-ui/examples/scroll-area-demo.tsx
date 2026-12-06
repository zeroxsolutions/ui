import { Fragment, type ReactNode } from 'react';

import { ScrollArea, ScrollBar } from '@/registry/bases/base-ui/ui/scroll-area';
import { Separator } from '@/registry/bases/base-ui/ui/separator';

const TAGS = Array.from({ length: 30 }, (_, index) => `v1.2.0-beta.${30 - index}`);
const ALBUMS = ['Ornella', 'Tom', 'Vaishali', 'Ana', 'Bao', 'Kenji'];

/** Thirty tags scrolled down a short box, and six photo placeholders scrolled across a narrow one. */
function ScrollAreaDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <ScrollArea className="h-56 rounded-md border">
        <div className="flex flex-col gap-2 p-4">
          <p className="text-sm font-medium">Tags</p>
          {TAGS.map((tag) => (
            <Fragment key={tag}>
              <span className="text-sm">{tag}</span>
              <Separator />
            </Fragment>
          ))}
        </div>
      </ScrollArea>
      <ScrollArea className="rounded-md border whitespace-nowrap">
        <div className="flex w-max gap-4 p-4">
          {ALBUMS.map((name) => (
            <figure key={name} className="flex flex-col gap-2">
              <div className="bg-muted h-32 w-24" />
              <figcaption className="text-muted-foreground text-xs">Photo by {name}</figcaption>
            </figure>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}

export { ScrollAreaDemo };
