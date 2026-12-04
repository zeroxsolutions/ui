'use client';

import { useEffect, useRef } from 'react';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { useChromeHost } from './chrome-host';
import { asksForBlockMenu } from './snapshot/block-menu';
import { openLayoutRequest, type LayoutRequest } from './snapshot/layout';

/** Where a block whose toolbar a host draws stands, as the block's own toolbar rules read it. */
export interface BlockToolbarRequestOptions {
  /** Where the block starts; undefined asks nothing. */
  pos: number | undefined;
  kind: LayoutRequest['kind'];
  /** The block's drawn element, whose rect the request carries; null asks nothing. */
  anchor: HTMLElement | null;
  /** Whether the toolbar would show now, as the web draws it. */
  shows: boolean;
  /** Whether the block still holds the caret or is selected whole, focused or not. */
  holds: boolean;
}

/**
 * Asks the host drawing the editor's chrome for a block's toolbar, with a `block-toolbar` request, as the toolbar
 * comes to show, once per stay of the caret or the selection in the block. The content keeps the request open while
 * its selection stays in the block, a host's panel taking the focus meanwhile included, and closes it as the
 * selection leaves (`holdLayoutRequest`). While the content asks the host for the block menu, which picking a block
 * by its grip opens, the block's toolbar is not asked for. A web chrome asks nothing.
 */
export function useBlockToolbarRequest(
  editor: IEditor | null,
  { pos, kind, anchor, shows, holds }: BlockToolbarRequestOptions,
): void {
  const { chrome, request } = useChromeHost();
  // Whether this stay of the caret in the block has asked.
  const asked = useRef(false);

  useEffect(() => {
    if (!holds) asked.current = false;
  }, [holds]);

  useEffect(() => {
    if (chrome !== 'host' || !request || !editor || !shows || !anchor || pos === undefined || asked.current) return;
    asked.current = true;
    if (asksForBlockMenu(editor)) return;
    openLayoutRequest(editor, { pos, kind });
    const { x, y, width, height } = anchor.getBoundingClientRect();
    request({ type: 'block-toolbar', pos, kind, rect: { x, y, width, height } });
  }, [chrome, request, editor, shows, anchor, pos, kind]);
}
