import type { ReactNode } from 'react';

/** Four lines in the style's font: a plain one, then a medium, a muted semibold and a large bold one. */
function TextDemo(): ReactNode {
  return (
    <div className="flex flex-col gap-2 font-sans">
      <p>Saved</p>
      <p className="text-sm font-medium">Medium</p>
      <p className="text-muted-foreground text-sm font-semibold">Last edited today</p>
      <p className="text-lg font-bold">Invoice 1042</p>
    </div>
  );
}

export { TextDemo };
