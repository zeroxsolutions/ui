import type { ReactNode } from 'react';

import { Item } from '@/registry/bases/base-ui/ui/item';

/** The theme's colours as swatches, each over its token's name, then the font at each of its four weights. */
function ThemeDemo(): ReactNode {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-4">
        <ThemeDemoSwatch className="bg-background">background</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-foreground">foreground</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-primary">primary</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-secondary">secondary</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-muted">muted</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-accent">accent</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-destructive">destructive</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-border">border</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-success">success</ThemeDemoSwatch>
        <ThemeDemoSwatch className="bg-warning">warning</ThemeDemoSwatch>
      </div>
      <div className="flex flex-col gap-1 font-sans text-lg">
        <p className="font-normal">Regular 400</p>
        <p className="font-medium">Medium 500</p>
        <p className="font-semibold">Semibold 600</p>
        <p className="font-bold">Bold 700</p>
      </div>
    </div>
  );
}

/** One colour token: an outlined tile filled by the class in `className`, over the token's name in `children`. */
function ThemeDemoSwatch({ className, children }: { className: string; children: string }): ReactNode {
  return (
    <div className="flex w-20 flex-col gap-1.5">
      <Item variant="outline" size="xs">
        <div className={`h-8 flex-1 ${className}`} />
      </Item>
      <span className="text-muted-foreground text-xs">{children}</span>
    </div>
  );
}

export { ThemeDemo };
