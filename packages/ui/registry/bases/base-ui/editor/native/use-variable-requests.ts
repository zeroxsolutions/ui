'use client';

import { useEffect, useRef } from 'react';
import type { TriggerToken } from '@zeroxsolutions/editor-core/composer/index';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChromeRequest } from './protocol';
import { caretRectOf } from './request-rect';

/** The variable menu an editor has asked a host for, as a host's bridge reads it and closes it. */
interface VariableRequestState {
  /** What the author typed after the variable's opening of the menu asked for; null while none is asked for. */
  query: string | null;
  /** Closes the menu asked for as Escape does, sending no `variable-closed`; false where none is asked for. */
  dismiss(): boolean;
  /** Deletes the opening and the query typed after it, as a pick from the web's menu does; false where none is typed. */
  deleteQuery(): boolean;
}

/** The variable menu each editor that `useVariableRequests` asks for holds, while the hook asks for it. */
const VARIABLE_REQUESTS = new WeakMap<IEditor, VariableRequestState>();

/** The callbacks waiting on each editor's variable query, by the editor. */
const VARIABLE_QUERY_LISTENERS = new WeakMap<IEditor, Set<() => void>>();

/** Calls `listener` each time `variableQueryOf(editor)` changes; the returned function stops it. */
export function onVariableQueryChange(editor: IEditor, listener: () => void): () => void {
  let listeners = VARIABLE_QUERY_LISTENERS.get(editor);
  if (listeners === undefined) {
    listeners = new Set();
    VARIABLE_QUERY_LISTENERS.set(editor, listeners);
  }
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** What the author typed after the opening of the variable menu `editor` asks a host for; null while it asks for none. */
export function variableQueryOf(editor: IEditor): string | null {
  return VARIABLE_REQUESTS.get(editor)?.query ?? null;
}

/**
 * Closes the variable menu `editor` asks a host for, as the host closed it: the menu stays closed while its opening
 * lingers, as after Escape, and no `variable-closed` is sent back. Answers false where no menu is asked for.
 */
export function dismissVariableRequest(editor: IEditor): boolean {
  return VARIABLE_REQUESTS.get(editor)?.dismiss() ?? false;
}

/**
 * Deletes the variable's opening and the query typed after it, of the menu `editor` asks a host for, so a variable
 * the host's menu inserts takes their place. Answers false, deleting nothing, where no menu is asked for.
 */
export function deleteVariableQuery(editor: IEditor): boolean {
  return VARIABLE_REQUESTS.get(editor)?.deleteQuery() ?? false;
}

/**
 * Asks the host for the variable menu where the web's `{{` menu would open it, by `token`'s own opening and the
 * characters it lets stand before it: a `variable` request each time the typed query changes or the page scrolls
 * or resizes under it, and `variable-closed` once the opening is gone, Escape dismissed it, or `editor` became
 * null or the component unmounted with the menu open. The typed opening and query keep the web menu's inline
 * highlight. A host closes the menu itself through `dismissVariableRequest`, and reads the typed query through
 * `variableQueryOf`. Pass a null `editor` to ask nothing.
 */
export function useVariableRequests(
  editor: IEditor | null,
  onRequest: ((request: ChromeRequest) => void) | undefined,
  token: Pick<TriggerToken, 'char' | 'boundary'>,
): void {
  const live = useRef({ onRequest, token });
  live.current = { onRequest, token };

  useEffect(() => {
    if (!editor) return;
    // The trigger and query of the last request while the menu is open. The highlight painted around the query
    // moves the caret a few pixels, which is no news to a host already anchored there.
    let sent: string | null = null;
    // Where Escape dismissed a trigger, which stays closed while its opening lingers, as in `TriggerMenu`.
    let dismissedFrom: number | null = null;
    let openFrom: number | null = null;

    const typed = () => {
      const { char, boundary } = live.current.token;
      return editor.isEditable() ? editor.triggerQuery(char, { boundary }) : null;
    };
    const state: VariableRequestState = {
      query: null,
      dismiss: () => {
        if (openFrom === null) return false;
        dismissedFrom = openFrom;
        forget();
        sent = null;
        return true;
      },
      deleteQuery: () => {
        const query = openFrom === null ? null : typed();
        if (!query) return false;
        return editor.run('deleteRange', { from: query.from, to: query.to });
      },
    };

    const setQuery = (query: string | null) => {
      if (state.query === query) return;
      state.query = query;
      for (const listener of VARIABLE_QUERY_LISTENERS.get(editor) ?? []) listener();
    };
    // The slash menu's requests paint the same highlight, so only the one this hook painted is cleared.
    const forget = () => {
      if (openFrom !== null && editor.status !== 'destroyed') editor.setSlashDecoration(null);
      openFrom = null;
      setQuery(null);
    };
    const close = () => {
      forget();
      if (sent === null) return;
      sent = null;
      live.current.onRequest?.({ type: 'variable-closed' });
    };
    VARIABLE_REQUESTS.set(editor, state);

    const sync = (moved: boolean) => {
      const query = typed();
      if (!query) dismissedFrom = null;
      const rect = caretRectOf(editor);
      if (!query || !rect || dismissedFrom === query.from) {
        close();
        return;
      }
      openFrom = query.from;
      setQuery(query.query);
      editor.setSlashDecoration({ from: query.from, to: query.to, ghost: '' });
      const key = JSON.stringify([query.from, query.query]);
      if (key === sent && !moved) return;
      sent = key;
      live.current.onRequest?.({ type: 'variable', query: query.query, rect });
    };

    // The query is typed into the content, so its Escape is a key the content takes.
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
      if (VARIABLE_REQUESTS.get(editor) === state) VARIABLE_REQUESTS.delete(editor);
      // The editor stops asking as it turns read-only or unmounts, which leaves no typed change to close the menu on.
      close();
    };
  }, [editor]);
}
