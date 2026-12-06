'use client';

import type { ReactNode } from 'react';

import {
  IconGallery,
  IconGalleryInstall,
  IconGallerySearch,
  useIconGallery,
} from '@zeroxsolutions/ui/site/components/data-display/icon-gallery';
import { IconGrid } from '@zeroxsolutions/ui/site/components/data-display/icon-grid';
import type { IconSet } from '@zeroxsolutions/ui/site/lib/icon-sets';

interface WebIconGalleryProps {
  sets: IconSet[];
}

interface WebIconGalleryRootProps extends WebIconGalleryProps {
  /** The origin the registry is served from, whose React Native item of the picked icon's name the panel installs. */
  registryHomepage: string;
}

/** The gallery of the web icons, each drawn in a tile that plays it, and each installed for React or React Native. */
function WebIconGallery({ sets, registryHomepage }: WebIconGalleryRootProps): ReactNode {
  return (
    <IconGallery data-slot="web-icon-gallery" sets={sets} nativeOrigin={registryHomepage}>
      <IconGallerySearch />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <WebIconGalleryGrid sets={sets} />
        </div>
        <div className="lg:sticky lg:top-20 lg:w-96">
          <IconGalleryInstall />
        </div>
      </div>
    </IconGallery>
  );
}

/** The icons the search leaves, the picked one marked. */
function WebIconGalleryGrid({ sets }: WebIconGalleryProps): ReactNode {
  return <IconGrid data-slot="web-icon-gallery-grid" sets={sets} {...useIconGallery()} />;
}

export { WebIconGallery };
