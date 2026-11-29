'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

import { ComponentPreview } from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/component-preview';
import {
  IconGallery,
  IconGalleryInstall,
  IconGallerySearch,
  useIconGallery,
} from '@zeroxsolutions/ui/site/components/data-display/icon-gallery';
import type { IconSet } from '@zeroxsolutions/ui/site/lib/icon-sets';
import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';

import {
  ICON_GALLERY_DEMO,
  iconGalleryMessageOf,
  iconGalleryQueryMessage,
  nativeIconUsage,
} from '../../lib/native-icon-gallery';
import { NativePreviewFrame, type NativePreviewFrameHandle } from './native-preview-frame';

interface NativeIconGalleryFrameProps {
  engine: NativeEngine;
}

/**
 * The gallery demo in the engine's preview, which draws the icons. It sends the demo the search and the pick once
 * the demo says it listens, and again as either changes, and hands on the icon tapped there.
 */
function NativeIconGalleryFrame({ engine }: NativeIconGalleryFrameProps): ReactNode {
  const { query, picked, onPick } = useIconGallery();
  const frame = useRef<NativePreviewFrameHandle>(null);
  const ready = useRef(false);
  // The latest of each, read by a message handler the frame keeps for as long as it shows one page.
  const latest = useRef({ query, picked, onPick });
  useLayoutEffect(() => {
    latest.current = { query, picked, onPick };
  });

  useEffect(() => {
    if (ready.current) frame.current?.post(iconGalleryQueryMessage(query, picked));
  }, [query, picked]);

  const onMessage = useCallback((data: unknown) => {
    const message = iconGalleryMessageOf(data);
    if (message?.kind === 'ready') {
      ready.current = true;
      frame.current?.post(iconGalleryQueryMessage(latest.current.query, latest.current.picked));
    } else if (message?.kind === 'pick') {
      latest.current.onPick(message.name);
    }
  }, []);

  return (
    <ComponentPreview data-slot="native-icon-gallery-frame">
      <NativePreviewFrame ref={frame} engine={engine} demo={ICON_GALLERY_DEMO} onMessage={onMessage} />
    </ComponentPreview>
  );
}

interface NativeIconGalleryProps {
  /** The engine the page is read under, whose preview app draws the icons. */
  engine: NativeEngine;
  sets: IconSet[];
}

/**
 * The gallery of the native icons: the page's search box and install panel, around the engine's preview drawing
 * the icons in a frame.
 */
function NativeIconGallery({ engine, sets }: NativeIconGalleryProps): ReactNode {
  return (
    <IconGallery data-slot="native-icon-gallery" sets={sets} usage={nativeIconUsage}>
      <IconGallerySearch />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <NativeIconGalleryFrame engine={engine} />
        </div>
        <div className="lg:sticky lg:top-20 lg:w-96">
          <IconGalleryInstall />
        </div>
      </div>
    </IconGallery>
  );
}

export { NativeIconGallery };
