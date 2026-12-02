'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { ItemDescription, ItemTitle } from '@/registry/bases/base-ui/ui/item';
import { Popover } from '@/registry/bases/base-ui/ui/popover';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import type { CaretRect, IEditor, SlashItem, TriggerQuery } from '@zeroxsolutions/editor-core/document/core/index';
import { filterSlashItems, groupByHeading } from '@zeroxsolutions/editor-core/document/ui/index';
import { RectPopover } from './rect-popover';
import { pinHorizontal } from './selection-rect';
import { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList } from './editor-menu';

/**
 * The slash (`/`) insert menu — Notion-style **inline**: typing `/` leaves the
 * `/` (and everything typed after it) as real text in the document, painted with
 * a gray `slash-active` highlight and a faint inline ghost right after the caret
 * (the `/<placeholder>` hint on an empty query, or the highlighted item's
 * autocomplete completion as you type). The popup is a `Popover` anchored to the
 * caret by `RectPopover` (non-modal by default and with `initialFocus={false}` so
 * the editor keeps focus and the typed `/query` keeps flowing into the document);
 * its rows, empty state and scrolling are `EditorMenu`'s, and while its list is
 * drawn the editor reads as a combobox pointing at the highlighted item. Detection,
 * the delete-on-select range, the inline decoration and that combobox come from
 * the engine-free `IEditor` seams (`triggerQuery`, `setSlashDecoration`,
 * `setTriggerListbox`); picking an item deletes the typed `/query` and dispatches
 * the item's command through the façade. Keyboard nav (↑/↓, Enter/Tab, Esc) is
 * handled here because the editor keeps focus (the query is typed into it), so a
 * cmdk input can't own the keys.
 */
type SlashMenuProps = Omit<
  ComponentProps<typeof RectPopover>,
  'rect' | 'children' | 'side' | 'align' | 'initialFocus'
> & {
  editor: IEditor;
  items: SlashItem[];
  /** The inline ghost shown right after `/` on an empty query (Notion's
   *  `/<placeholder>`). Defaults to `Type to search`. */
  placeholder?: string;
  /** What the menu says when no item matches the query. Defaults to `No matching blocks`. */
  emptyText?: string;
  /** The list's accessible name. Defaults to `Blocks`. */
  label?: string;
};

function SlashMenu({
  editor,
  items,
  placeholder = 'Type to search',
  emptyText = 'No matching blocks',
  label = 'Blocks',
  className,
  ...props
}: SlashMenuProps): ReactNode {
  const listId = useId();
  const [active, setActive] = useState<TriggerQuery | null>(null);
  const [point, setPoint] = useState<CaretRect | null>(null);
  const [index, setIndex] = useState(0);
  // Position dismissed via Esc — suppresses reopening at the same `/` while the
  // text lingers, until the caret moves to a different trigger (or none).
  const dismissedFrom = useRef<number | null>(null);
  // The trigger the menu's anchor was first read at, so a re-read keeps its left edge.
  const openedFrom = useRef<number | null>(null);

  // Read again with each trigger state, so an item is offered only where its command can run at the caret.
  const filtered = useMemo(
    () => filterSlashItems(items, active?.query ?? '').filter((item) => editor.can(item.command, item.args)),
    [editor, items, active],
  );
  const groups = useMemo(() => groupByHeading(filtered), [filtered]);
  // The flattened render order — arrow-key nav walks this, so the highlight
  // tracks what's actually on screen even when items span multiple groups.
  const ordered = useMemo(() => groups.flatMap(([, groupItems]) => groupItems), [groups]);

  const orderedRef = useRef(ordered);
  orderedRef.current = ordered;
  const indexRef = useRef(index);
  indexRef.current = index;
  const activeRef = useRef(active);
  activeRef.current = active;

  // Recompute the trigger state on every doc/selection/focus change (plus scroll
  // and resize, so the popup follows the caret): open at the caret when `/query`
  // is present, close otherwise. No `/` keystroke is intercepted — the `/` is
  // ordinary typed text, which is what keeps it visible.
  useEffect(() => {
    const sync = () => {
      if (!editor.isEditable() || !editor.isFocused()) {
        openedFrom.current = null;
        setActive(null);
        return;
      }
      const query = editor.triggerQuery('/');
      if (!query) {
        dismissedFrom.current = null;
        openedFrom.current = null;
        setActive(null);
        return;
      }
      if (dismissedFrom.current === query.from) {
        setActive(null);
        return;
      }
      setActive(query);
      const caret = editor.caretRect();
      // Read before the update: React may run the updater after the ref below has moved on.
      const sameTrigger = openedFrom.current === query.from;
      setPoint((opened) => (sameTrigger ? pinHorizontal(caret, opened) : caret));
      openedFrom.current = query.from;
    };
    sync();
    // Engine-synced selection/focus events (not raw DOM `selectionchange`) so
    // `triggerQuery`/`caretRect` read current state; `onChange` covers typing;
    // scroll/resize keep the popup pinned to the caret.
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
  }, [editor]);

  // The inline ghost after the caret: the placeholder on an empty query, else
  // the highlighted item's completion when its title extends what's typed (a
  // prefix match) — otherwise nothing (a keyword-only match has no completion).
  const ghost = useMemo(() => {
    if (!active) return '';
    if (active.query.length === 0) return placeholder;
    const item = ordered[index];
    const title = item?.title ?? '';
    return title.toLowerCase().startsWith(active.query.toLowerCase()) ? title.slice(active.query.length) : '';
  }, [active, ordered, index, placeholder]);

  // Paint the gray `/query` highlight + inline ghost while the menu is open, and
  // clear it the moment it closes (or the component unmounts).
  useEffect(() => {
    editor.setSlashDecoration(active ? { from: active.from, to: active.to, ghost } : null);
  }, [editor, active, ghost]);
  useEffect(() => () => editor.setSlashDecoration(null), [editor]);

  // Reset the highlight whenever the query narrows/widens the list.
  useEffect(() => setIndex(0), [active?.query]);

  const select = useCallback(
    (item: SlashItem) => {
      // Re-read the range at select time so a query typed after the last render
      // is still fully removed before the block command runs.
      const query = editor.triggerQuery('/');
      if (query) editor.run('deleteRange', { from: query.from, to: query.to });
      editor.run(item.command, item.args);
      editor.focus();
      setActive(null);
    },
    [editor],
  );

  const dismiss = useCallback(() => {
    dismissedFrom.current = activeRef.current?.from ?? null;
    setActive(null);
  }, []);

  // The editor keeps the focus, so it names the open listbox and its highlighted option for assistive tech. It is
  // cleared only where this menu named it, so a trigger menu on the same editor keeps its own.
  const [option, setOption] = useState<string | null>(null);
  const listbox = `${listId}-list`;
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

  // Own ↑/↓/Enter/Tab/Esc only while open — the editor still holds focus, so we
  // intercept at capture and stop these keys from moving the caret / inserting.
  useEffect(() => {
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
        if (!list.length) return;
        event.preventDefault();
        event.stopPropagation();
        select(list[indexRef.current] ?? list[0]);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [editor, active, dismiss, select]);

  return (
    <Popover open={Boolean(active && point)}>
      <RectPopover
        rect={point}
        side="bottom"
        align="start"
        // The editor owns the caret; the popover must not steal focus on open.
        initialFocus={false}
        data-slot="slash-menu"
        className={cn('cn-editor-menu', className)}
        {...props}
      >
        <EditorMenu
          highlighted={ordered[index]?.id ?? null}
          onHighlightedChange={(id) => setIndex(ordered.findIndex((item) => item.id === id))}
        >
          {ordered.length === 0 ? (
            <EditorMenuEmpty>{emptyText}</EditorMenuEmpty>
          ) : (
            <EditorMenuList
              id={listbox}
              aria-label={label}
              onActiveOptionChange={setOption}
              // Keep the editor focused so the selection/range survives the click.
              onMouseDown={(event) => event.preventDefault()}
            >
              {groups.map(([heading, groupItems], groupIndex) => (
                <div key={heading} role="group" aria-labelledby={`${listId}-${groupIndex}`} className="pb-1">
                  <div id={`${listId}-${groupIndex}`} className="cn-combobox-label">
                    {heading}
                  </div>
                  {groupItems.map((item) => (
                    <EditorMenuItem key={item.id} value={item.id} icon={item.icon} onClick={() => select(item)}>
                      <ItemTitle>{item.title}</ItemTitle>
                      {item.description && (
                        <ItemDescription className="line-clamp-1">{item.description}</ItemDescription>
                      )}
                    </EditorMenuItem>
                  ))}
                </div>
              ))}
            </EditorMenuList>
          )}
        </EditorMenu>
      </RectPopover>
    </Popover>
  );
}

export { SlashMenu };
export type { SlashMenuProps };
