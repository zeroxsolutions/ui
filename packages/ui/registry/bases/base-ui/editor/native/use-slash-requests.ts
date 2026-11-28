'use client';

import { useEffect, useRef } from 'react';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChromeRequest } from './protocol';
import { caretRectOf } from './request-rect';

/**
 * Asks the host for the slash menu where `SlashMenu` would open it: a `slash` request each time the typed `/query`
 * changes or the page scrolls or resizes under it, and `slash-closed` once the `/` is gone, Escape dismissed it, or
 * `editor` became null or the component unmounted with the menu open.
 * The `/query` keeps its inline highlight, with `placeholder` after a bare `/`. Pass a null `editor` to ask nothing.
 */
export function useSlashRequests(
  editor: IEditor | null,
  onRequest: ((request: ChromeRequest) => void) | undefined,
  placeholder: string,
): void {
  const live = useRef({ onRequest, placeholder });
  live.current = { onRequest, placeholder };

  useEffect(() => {
    if (!editor) return;
    // The trigger and query of the last request while the menu is open. The highlight painted around the `/query`
    // moves the caret a few pixels, which is no news to a host already anchored there.
    let sent: string | null = null;
    // Where Escape dismissed a trigger, which stays closed while its `/` lingers, as in `SlashMenu`.
    let dismissedFrom: number | null = null;
    let openFrom: number | null = null;

    const close = () => {
      if (editor.status !== 'destroyed') editor.setSlashDecoration(null);
      openFrom = null;
      if (sent === null) return;
      sent = null;
      live.current.onRequest?.({ type: 'slash-closed' });
    };

    const sync = (moved: boolean) => {
      const query = editor.isEditable() ? editor.triggerQuery('/') : null;
      if (!query) dismissedFrom = null;
      const rect = caretRectOf(editor);
      if (!query || !rect || dismissedFrom === query.from) {
        close();
        return;
      }
      openFrom = query.from;
      editor.setSlashDecoration({
        from: query.from,
        to: query.to,
        ghost: query.query.length === 0 ? live.current.placeholder : '',
      });
      const request: ChromeRequest = { type: 'slash', query: query.query, rect };
      const key = JSON.stringify([query.from, query.query]);
      if (key === sent && !moved) return;
      sent = key;
      live.current.onRequest?.(request);
    };

    // The `/query` is typed into the content, so its Escape is a key the content takes.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || openFrom === null) return;
      event.preventDefault();
      event.stopPropagation();
      dismissedFrom = openFrom;
      close();
    };

    const edited = () => sync(false);
    const moved = () => sync(true);
    edited();
    const offSelection = editor.onSelectionUpdate(edited);
    const offChange = editor.onChange(edited);
    window.addEventListener('scroll', moved, true);
    window.addEventListener('resize', moved);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      offSelection();
      offChange();
      window.removeEventListener('scroll', moved, true);
      window.removeEventListener('resize', moved);
      document.removeEventListener('keydown', onKeyDown, true);
      // The editor stops asking as it turns read-only or unmounts, which leaves no `/` change to close the menu on.
      close();
    };
  }, [editor]);
}
