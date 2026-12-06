'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ItemDescription, ItemTitle } from '@/registry/bases/base-ui/ui/item';
import { Popover } from '@/registry/bases/base-ui/ui/popover';
import type { CaretRect, IEditor, TriggerQuery } from '@zeroxsolutions/editor-core/document/core/index';
import { inputMethodTook } from '../composer-kit';
import { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList } from '../../document/ui/editor-menu';
import { RectPopover } from '../../document/ui/rect-popover';
import { pinHorizontal } from '../../document/ui/selection-rect';
import {
  defaultTriggerFilter,
  type TriggerOption,
  type TriggerToken,
} from '@zeroxsolutions/editor-core/composer/index';

/**
 * The one generic suggestion menu, driven by a `TriggerToken` descriptor - the
 * merge of the two hand-written `mention-menu` / `command-menu` (they were ~85%
 * identical). Typing the token's char leaves the `char query` as visible text
 * highlighted on the composer accent; the popup is a `Popover` anchored to the
 * caret by `RectPopover` (non-modal by default and with `initialFocus={false}`
 * so the editor keeps focus and the typed query keeps flowing in) whose rows,
 * empty state and scrolling are `EditorMenu`'s, a listbox named by `label`. Selecting an option deletes the typed query and commits the
 * token via `token.insert`.
 *
 * Every divergence between the old menus is read off the descriptor, not
 * branched here: `gate` (anywhere vs input-start), `queryField` (which text the
 * ghost/space-commit target), `commitOnSpace`, and `backspaceRestore`. The
 * inline-highlight write is non-interfering - the menu clears the shared slot
 * only if it previously painted it - so sibling token menus never wipe each
 * other's highlight.
 */
interface TriggerMenuProps {
  editor: IEditor;
  token: TriggerToken;
  /** The list's accessible name. Defaults to the token's `kind`. */
  label?: string;
}

/** The option text the typed query completes and commit-on-space matches - the
 *  label for a reference, the slug (or id) for an invocation. */
function queryText(token: TriggerToken, option: TriggerOption): string {
  return token.queryField === 'slug' ? (option.slug ?? option.id) : option.label;
}

/** Whether the char begins the single-block input - reads the canonical JSON so
 *  it stays engine-free. A committed leading token node makes this false, which
 *  is what keeps an invocation start-only and single. */
function charAtInputStart(editor: IEditor, char: string): boolean {
  const first = editor.getJSON().content?.[0]?.content?.[0];
  return first?.type === 'text' && (first.text ?? '').startsWith(char);
}

/** The [1, 2) range of the leading inline atom when it is a committed node of
 *  this token's type, plus the query text to restore (the char's editable form -
 *  the field the token queries against). Null otherwise. Position 1 is the start
 *  of the one paragraph's content (the `topContent: 'paragraph'` schema). Reads
 *  the raw node attrs directly - not `readRef`, whose per-token ref shape may
 *  rename the field (a command's slug becomes `name`). */
function leadingTokenNode(editor: IEditor, token: TriggerToken): { text: string; from: number; to: number } | null {
  const first = editor.getJSON().content?.[0]?.content?.[0];
  if (!first || first.type !== token.nodeName) return null;
  const attrs = (first.attrs ?? {}) as Record<string, unknown>;
  const query = token.queryField === 'slug' ? (attrs.slug ?? attrs.id ?? '') : (attrs.label ?? attrs.id ?? '');
  return { text: String(query), from: 1, to: 2 };
}

function TriggerMenu({ editor, token, label = token.kind }: TriggerMenuProps): ReactNode {
  const [active, setActive] = useState<TriggerQuery | null>(null);
  const [point, setPoint] = useState<CaretRect | null>(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<TriggerOption[]>([]);
  // The query `results` answers; the source is loading while it is not the active one.
  const [answered, setAnswered] = useState<TriggerQuery | null>(null);
  // Position dismissed via Esc - suppress reopening at the same char until the
  // caret moves to a different trigger (or none).
  const dismissedFrom = useRef<number | null>(null);
  // The trigger the menu's anchor was first read at, so a re-read keeps its left edge.
  const openedFrom = useRef<number | null>(null);

  const ordered = useMemo(
    () => (token.filter ?? defaultTriggerFilter)(results, active?.query ?? ''),
    [token, results, active?.query],
  );

  const orderedRef = useRef(ordered);
  orderedRef.current = ordered;
  const indexRef = useRef(index);
  indexRef.current = index;
  const activeRef = useRef(active);
  activeRef.current = active;
  const loadingRef = useRef(false);
  loadingRef.current = active !== null && answered !== active;

  // Recompute the trigger state on every doc/selection/focus change (plus scroll
  // and resize, so the popup follows the caret): open at the caret when the
  // token's `char query` is present and passes the gate; close otherwise. No
  // keystroke is intercepted - the char is ordinary typed text, kept visible.
  useEffect(() => {
    const sync = () => {
      if (!editor.isEditable() || !editor.isFocused()) {
        openedFrom.current = null;
        setActive(null);
        return;
      }
      const query = editor.triggerQuery(token.char, { boundary: token.boundary });
      const gated = token.gate === 'line-start' && !charAtInputStart(editor, token.char);
      if (!query || gated) {
        dismissedFrom.current = null;
        openedFrom.current = null;
        setActive(null);
        return;
      }
      if (dismissedFrom.current === query.from) {
        setActive(null);
        return;
      }
      // A scroll or a resize reads the same query again; kept, it asks the source nothing and leaves Enter its row.
      setActive((open) =>
        open && open.query === query.query && open.from === query.from && open.to === query.to ? open : query,
      );
      const caret = editor.caretRect();
      // Read before the update: React may run the updater after the ref below has moved on.
      const sameTrigger = openedFrom.current === query.from;
      setPoint((opened) => (sameTrigger ? pinHorizontal(caret, opened) : caret));
      openedFrom.current = query.from;
    };
    sync();
    const offSelection = editor.onSelectionUpdate(sync);
    const offChange = editor.onChange(sync);
    window.addEventListener('scroll', sync, true);
    window.addEventListener('resize', sync);
    return () => {
      offSelection();
      offChange();
      window.removeEventListener('scroll', sync, true);
      window.removeEventListener('resize', sync);
    };
  }, [editor, token]);

  // Query the source as the typed query changes. A sync array populates
  // immediately (no microtask defer, so the list is present on first paint); a
  // promise resolves later and ignores a stale in-flight result on cancel. A
  // source that fails answers with no options, and the host still sees its
  // error. Before paint, so no key lands between a query and a sync answer.
  useLayoutEffect(() => {
    if (!active) return;
    let cancelled = false;
    const answer = (options: TriggerOption[]): void => {
      if (cancelled) return;
      setResults(options);
      setAnswered(active);
    };
    let out: ReturnType<TriggerToken['source']>;
    try {
      out = token.source(active.query);
    } catch (error) {
      answer([]);
      reportError(error);
      return;
    }
    if (!(out instanceof Promise)) {
      answer(out);
      return;
    }
    void out.then(answer, (error: unknown) => {
      answer([]);
      throw error;
    });
    return () => {
      cancelled = true;
    };
  }, [token, active]);

  // The inline completion ghost: the highlighted option's query text when it
  // extends what's typed (a prefix match), else nothing.
  const ghost = useMemo(() => {
    if (!active || active.query.length === 0) return '';
    const text = ordered[index] ? queryText(token, ordered[index]) : '';
    return text.toLowerCase().startsWith(active.query.toLowerCase()) ? text.slice(active.query.length) : '';
  }, [token, active, ordered, index]);

  // Paint the `char query` highlight (+ completion ghost) while open, clearing
  // it only if THIS menu painted it (so a sibling token menu is never wiped).
  const painted = useRef(false);
  useEffect(() => {
    if (active) {
      editor.setSlashDecoration({ from: active.from, to: active.to, ghost });
      painted.current = true;
    } else if (painted.current) {
      editor.setSlashDecoration(null);
      painted.current = false;
    }
  }, [editor, active, ghost]);
  useEffect(
    () => () => {
      if (painted.current) editor.setSlashDecoration(null);
    },
    [editor],
  );

  useEffect(() => setIndex(0), [active?.query]);

  const select = useCallback(
    (option: TriggerOption) => {
      // Re-read the range at select time so a query typed after the last render
      // is still fully removed before the token is committed.
      const match = editor.triggerQuery(token.char, { boundary: token.boundary });
      if (match) editor.run('deleteRange', { from: match.from, to: match.to });
      token.insert(editor, option);
      editor.focus();
      setActive(null);
    },
    [editor, token],
  );

  const dismiss = useCallback(() => {
    dismissedFrom.current = activeRef.current?.from ?? null;
    setActive(null);
  }, []);

  // The editor keeps the focus, so it names the open listbox and its highlighted option for assistive tech. It is
  // cleared only where this menu named it, so a sibling token menu keeps its own.
  const listbox = useId();
  const [option, setOption] = useState<string | null>(null);
  const listed = Boolean(active && point) && ordered.length > 0;
  const named = useRef(false);
  useEffect(() => {
    if (listed) {
      editor.setTriggerListbox({ listbox, option });
      named.current = true;
    } else if (named.current) {
      editor.setTriggerListbox(null);
      named.current = false;
    }
  }, [editor, listed, listbox, option]);
  useEffect(
    () => () => {
      if (named.current && editor.status !== 'destroyed') editor.setTriggerListbox(null);
    },
    [editor],
  );

  // Own the keys while the menu is open (the editor keeps focus): arrows move the
  // highlight; Enter/Tab commit, Enter nothing while the options load; Esc dismisses; and - when the token opts in -
  // Space commits when the typed query is the exact query-text/label of an
  // option (Discord-style auto-detect), otherwise Space falls through literally.
  useLayoutEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const list = orderedRef.current;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        setIndex((i) => (list.length ? (i + 1) % list.length : 0));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        setIndex((i) => (list.length ? (i - 1 + list.length) % list.length : 0));
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        // Shift+Enter is the editor's line break, and an input method's Enter its own.
        if (event.key === 'Enter' && (event.shiftKey || inputMethodTook(event))) return;
        if (event.key === 'Enter' && loadingRef.current) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        if (!list.length) return;
        event.preventDefault();
        event.stopPropagation();
        select(list[indexRef.current] ?? list[0]);
        return;
      }
      if (event.key === ' ' && token.commitOnSpace) {
        const needle = (activeRef.current?.query ?? '').trim().toLowerCase();
        const exact = list.find(
          (option) => queryText(token, option).toLowerCase() === needle || option.label.toLowerCase() === needle,
        );
        if (exact) {
          event.preventDefault();
          event.stopPropagation();
          select(exact);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [token, active, dismiss, select]);

  // Backspace on a committed leading pill restores it to editable `char slug`
  // text (invocation only). The caret right after the leading node - or that
  // node selected - deletes it and re-inserts the slug, which re-triggers this
  // menu. Active whenever such a node leads the line, independent of open state.
  useEffect(() => {
    if (!token.backspaceRestore) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Backspace') return;
      const node = leadingTokenNode(editor, token);
      if (!node) return;
      const selection = editor.getSelection();
      const afterNode = selection.empty && selection.from === node.to;
      const nodeSelected = selection.from === node.from && selection.to === node.to;
      if (!afterNode && !nodeSelected) return;
      event.preventDefault();
      event.stopPropagation();
      editor.run('deleteRange', { from: node.from, to: node.to });
      editor.run('insertContent', {
        content: { type: 'text', text: `${token.char}${node.text}` },
      });
      editor.focus();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [editor, token]);

  return (
    <Popover open={Boolean(active && point)}>
      <RectPopover
        rect={point}
        side="bottom"
        align="start"
        // The editor owns the caret; the popover must not steal focus on open.
        initialFocus={false}
        data-slot="trigger-menu"
        data-token-kind={token.kind}
        size="sm"
        className="cn-editor-menu"
      >
        <EditorMenu
          size="sm"
          highlighted={ordered[index]?.id ?? null}
          onHighlightedChange={(id) => setIndex(ordered.findIndex((option) => option.id === id))}
        >
          {ordered.length === 0 ? (
            <EditorMenuEmpty>{token.emptyText ?? 'No matches'}</EditorMenuEmpty>
          ) : (
            <EditorMenuList
              id={listbox}
              aria-label={label}
              onActiveOptionChange={setOption}
              // Keep the editor focused so the range survives the click.
              onMouseDown={(event) => event.preventDefault()}
            >
              {ordered.map((option) => (
                <EditorMenuItem
                  key={option.id}
                  value={option.id}
                  icon={option.icon}
                  media={token.menuMedia}
                  onClick={() => select(option)}
                >
                  <ItemTitle>{option.label}</ItemTitle>
                  {option.description && (
                    <ItemDescription className="line-clamp-1">{option.description}</ItemDescription>
                  )}
                </EditorMenuItem>
              ))}
            </EditorMenuList>
          )}
        </EditorMenu>
      </RectPopover>
    </Popover>
  );
}

export { TriggerMenu };
export type { TriggerMenuProps };
