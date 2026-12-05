import { Suspense, lazy, useState, type ReactNode } from 'react';

import { Text } from '@/components/ui/text';

// Its own chunk on the web: every style's demos share one bundle, which would otherwise carry each style's copy of
// the whole set to every page that draws any demo.
const IconGalleryDemoGrid = lazy(() =>
  import('./icon-gallery-grid').then(({ IconGalleryGrid: Grid }) => ({ default: Grid })),
);

/**
 * Every animated icon of the lucide set, each in a tile that plays it on press-in and on focus, and that marks it on a
 * tap.
 */
function IconGalleryDemo(): ReactNode {
  const [picked, setPicked] = useState<string>();

  return (
    <Suspense fallback={<Text className="text-muted-foreground">Loading the icons</Text>}>
      <IconGalleryDemoGrid picked={picked} onPick={setPicked} />
    </Suspense>
  );
}

export { IconGalleryDemo };
