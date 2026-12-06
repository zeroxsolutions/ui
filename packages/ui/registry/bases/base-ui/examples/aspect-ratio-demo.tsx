import { Image } from 'lucide-react';
import type { ReactNode } from 'react';

import { AspectRatio } from '@/registry/bases/base-ui/ui/aspect-ratio';

/** A 16:9 frame holding an image icon and its ratio, and a square frame half as wide. */
function AspectRatioDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <AspectRatio ratio={16 / 9} className="bg-muted flex flex-col items-center justify-center gap-2 rounded-lg">
        <Image className="text-muted-foreground size-8" />
        <span className="text-muted-foreground text-sm">16 : 9</span>
      </AspectRatio>
      <div className="w-1/2">
        <AspectRatio ratio={1} className="bg-muted flex items-center justify-center rounded-lg">
          <span className="text-muted-foreground text-sm">1 : 1</span>
        </AspectRatio>
      </div>
    </div>
  );
}

export { AspectRatioDemo };
