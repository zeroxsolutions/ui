'use client';

import { useEffect, useRef } from 'react';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChromeRequest } from './protocol';
import { caretRectOf } from './request-rect';

/** The slash menu an editor has asked a host for, as a host's bridge reads it and closes it. */
interface SlashRequestState {
  /** What the author typed after the `/` of the menu asked for; null while none is asked for. */
  query: string | null;
  /** Closes the menu asked for as Escape does, sending no `slash-closed`; false where none is asked for. */
  dismiss(): boolean;
}

/** The slash menu each editor that `useSlashRequests` asks for holds, while the hook asks for it. */
const SLASH_REQUESTS = new WeakMap<IEditor, SlashRequestState>();

/** The callbacks waiting on each editor's slash query, by the editor. */
const SLASH_QUERY_LISTENERS = new WeakMap<IEditor, Set<() => void>>();

/** Calls `listener` each time `slashQueryOf(editor)` changes; the returned function stops it. */
export function onSlashQueryChange(editor: IEditor, listener: () => void): () => void {
  let listeners = SLASH_QUERY_LISTENERS.get(editor);
  if (listeners === undefined) {
    listeners = new Set();
    SLASH_QUERY_LISTENERS.set(editor, listeners);
  }
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** What the author typed after the `/` of the slash menu `editor` asks a host for; null while it asks for none. */
export function slashQueryOf(editor: IEditor): string | null {
  return SLASH_REQUESTS.get(editor)?.query ?? null;
}

/**
 * Closes the slash menu `editor` asks a host for, as the host closed it: the menu stays closed while its `/` lingers,
 * as after Escape, and no `slash-closed` is sent back. Answers false where no menu is asked for, as once the content
 * has already sent `slash-closed`.
 */
export function dismissSlashRequest(editor: IEditor): boolean {
  return SLASH_REQUESTS.get(editor)?.dismiss() ?? false;
}

/**
 * Asks the host for the slash menu where `SlashMenu` would open it: a `slash` request each time the typed `/query`
 * changes or the page scrolls or resizes under it, and `slash-closed` once the `/` is gone, Escape dismissed it, or
 * `editor` became null or the component unmounted with the menu open. A host closes the menu itself through
 * `dismissSlashRequest`, and reads the typed query through `slashQueryOf`.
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

    const state: SlashRequestState = {
      query: null,
      dismiss: () => {
        if (openFrom === null) return false;
        dismissedFrom = openFrom;
        forget();
        sent = null;
        return true;
      },
    };

    const setQuery = (typed: string | null) => {
      if (state.query === typed) return;
      state.query = typed;
      for (const listener of SLASH_QUERY_LISTENERS.get(editor) ?? []) listener();
    };
    // The variable menu's requests paint the same highlight, so only the one this hook painted is cleared.
    const forget = () => {
      if (openFrom !== null && editor.status !== 'destroyed') editor.setSlashDecoration(null);
      openFrom = null;
      setQuery(null);
    };
    const close = () => {
      forget();
      if (sent === null) return;
      sent = null;
      live.current.onRequest?.({ type: 'slash-closed' });
    };
    SLASH_REQUESTS.set(editor, state);

    const sync = (moved: boolean) => {
      const query = editor.isEditable() ? editor.triggerQuery('/') : null;
      if (!query) dismissedFrom = null;
      const rect = caretRectOf(editor);
      if (!query || !rect || dismissedFrom === query.from) {
        close();
        return;
      }
      openFrom = query.from;
      setQuery(query.query);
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
      if (SLASH_REQUESTS.get(editor) === state) SLASH_REQUESTS.delete(editor);
      // The editor stops asking as it turns read-only or unmounts, which leaves no `/` change to close the menu on.
      close();
    };
  }, [editor]);
}
