'use client';

import { useCallback, useEffect, useId, useState, type ComponentProps, type ReactNode } from 'react';
import { LayoutPanelTopIcon } from '@/registry/bases/base-ui/icons/lucide/layout-panel-top-icon';
import { SearchIcon } from '@/registry/bases/base-ui/icons/lucide/search-icon';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/bases/base-ui/ui/card';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/registry/bases/base-ui/ui/input-group';
import { ItemDescription, ItemTitle } from '@/registry/bases/base-ui/ui/item';
import type { BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  EditorMenu,
  EditorMenuEmpty,
  EditorMenuItem,
  EditorMenuList,
  type EditorMenuItemProps,
} from '../../ui/editor-menu';
import { startPresetDrag } from './presets-feature';

/** Every string the presets panel draws. */
interface EditorPresetsPanelMessages {
  /** The panel's heading, which names its region and its list. */
  title: string;
  /** The search field's label and placeholder. */
  search: string;
  /** What the panel says when the editor can hold none of the presets now, or none matches the search. */
  empty: string;
  /** Why a listed preset's click inserts nothing: it does not fit where a click puts it, though a drop elsewhere does. */
  notAtCaret: string;
}

const DEFAULT_EDITOR_PRESETS_PANEL_MESSAGES: EditorPresetsPanelMessages = {
  title: 'Presets',
  search: 'Search presets',
  empty: 'No presets fit here',
  notAtCaret: 'Does not fit where a click puts it; drag it to a spot that takes it',
};

/** More presets than this, and a panel given no parts offers a search over them. */
const SEARCH_AFTER = 6;

interface EditorPresetsPanelProps extends ComponentProps<typeof Card> {
  editor: IEditor;
  /**
   * The presets the editor was built with; the panel lists those `insertPreset` can insert somewhere, and a click
   * inserts one at the top level only.
   */
  presets: readonly BlockPreset[];
  /** The host's words for any string the panel draws; the rest stay English. */
  messages?: Partial<EditorPresetsPanelMessages>;
  /**
   * The parts a host places among its own markup. Given none, the panel draws `EditorPresetsPanelHeader`, then
   * `EditorPresetsPanelContent` holding `EditorPresetsPanelSearch`, over more than six presets, and
   * `EditorPresetsPanelList`.
   */
  children?: ReactNode;
}

/** A preset the editor can hold somewhere, and whether it can go where a click puts it. */
interface PresetRow {
  preset: BlockPreset;
  clickable: boolean;
}

/** Where a click puts a preset: the top level, so a lane the caret was left in by the last insert takes nothing. */
const CLICKED = { level: 'top' } as const;

/**
 * The presets the editor can hold somewhere, read as those it can insert at the start of the document: a lane
 * takes fewer presets than the document does, never more.
 */
function rowsOf(editor: IEditor, presets: readonly BlockPreset[]): readonly PresetRow[] {
  return presets
    .filter(({ id }) => editor.can('insertPreset', { id, at: 0 }))
    .map((preset) => ({ preset, clickable: editor.can('insertPreset', { id: preset.id, ...CLICKED }) }));
}

const sameRows = (a: readonly PresetRow[], b: readonly PresetRow[]): boolean =>
  a.length === b.length &&
  a.every((row, index) => row.preset === b[index].preset && row.clickable === b[index].clickable);

/**
 * The rows of `presets`, read again as the selection or the document changes, after each render, and when
 * `refresh` is called. The editor reports no change of its editability, and an email editor none of its locked
 * structure, so a host that changes either without drawing the panel again leaves it to `refresh`.
 */
function usePresetRows(
  editor: IEditor,
  presets: readonly BlockPreset[],
): { rows: readonly PresetRow[]; refresh(): void } {
  const [rows, setRows] = useState(() => rowsOf(editor, presets));
  const refresh = useCallback(() => {
    const next = rowsOf(editor, presets);
    setRows((previous) => (sameRows(previous, next) ? previous : next));
  }, [editor, presets]);
  useEffect(() => {
    const offSelection = editor.onSelectionUpdate(refresh);
    const offChange = editor.onChange(refresh);
    return () => {
      offSelection();
      offChange();
    };
  }, [editor, refresh]);
  useEffect(() => {
    // After the rest of this render's effects, one of which may be the editor's own taking a new editability.
    queueMicrotask(refresh);
  });
  return { rows, refresh };
}

/** Whether `preset`'s label or one of its keywords holds `query`, in any case. */
function matches(preset: BlockPreset, query: string): boolean {
  const wanted = query.trim().toLocaleLowerCase();
  return [preset.label, ...preset.keywords].some((word) => word.toLocaleLowerCase().includes(wanted));
}

/** What the root hands the parts drawn inside it. */
interface EditorPresetsPanelState {
  text: EditorPresetsPanelMessages;
  /** The presets the editor can hold now, before the search. */
  rows: readonly PresetRow[];
  query: string;
  search(query: string): void;
  insert(id: string): void;
  /** The id of the line saying why a preset that does not fit where a click puts it inserts nothing on a click. */
  notAtCaretId: string;
}

const [EditorPresetsPanelProvider, useEditorPresetsPanel] =
  createFamilyContext<EditorPresetsPanelState>('EditorPresetsPanel');

/**
 * The presets an editor can hold, for a host to place beside it: a click inserts one at the top level, after the
 * top-level block holding the caret or at the end of a document the editor never had the focus in, and a drag
 * drops one where the pointer lets go, a lane included. A preset the editor refuses where a click puts it is
 * listed with its click refused and the reason read to assistive tech. Drawn in the Document Editor's menu rows.
 */
function EditorPresetsPanel({
  editor,
  presets,
  messages,
  className,
  children,
  onPointerEnter,
  onFocus,
  ...props
}: EditorPresetsPanelProps): ReactNode {
  const text = { ...DEFAULT_EDITOR_PRESETS_PANEL_MESSAGES, ...messages };
  const notAtCaretId = useId();
  const [query, search] = useState('');
  const { rows, refresh } = usePresetRows(editor, presets);
  const state: EditorPresetsPanelState = {
    text,
    rows,
    query,
    search,
    insert: (id) => {
      if (editor.run('insertPreset', { id, ...CLICKED })) editor.focus();
    },
    notAtCaretId,
  };
  return (
    <Card
      size="sm"
      role="region"
      aria-label={text.title}
      data-slot="editor-presets-panel"
      className={cn('min-h-0', className)}
      {...props}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        refresh();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        refresh();
      }}
    >
      <EditorPresetsPanelProvider value={state}>
        {children ?? (
          <>
            <EditorPresetsPanelHeader />
            <EditorPresetsPanelContent>
              {presets.length > SEARCH_AFTER && <EditorPresetsPanelSearch />}
              <EditorPresetsPanelList />
            </EditorPresetsPanelContent>
          </>
        )}
      </EditorPresetsPanelProvider>
      <span id={notAtCaretId} data-slot="editor-presets-panel-reason" hidden>
        {text.notAtCaret}
      </span>
    </Card>
  );
}

/** The panel's header; given no children, its title from the panel's words. */
function EditorPresetsPanelHeader({ children, ...props }: ComponentProps<typeof CardHeader>): ReactNode {
  const { text } = useEditorPresetsPanel('EditorPresetsPanelHeader');
  return (
    <CardHeader data-slot="editor-presets-panel-header" {...props}>
      {children ?? <CardTitle data-slot="editor-presets-panel-title">{text.title}</CardTitle>}
    </CardHeader>
  );
}

/** The panel's body, which holds the search above the list. */
function EditorPresetsPanelContent({ className, ...props }: ComponentProps<typeof CardContent>): ReactNode {
  useEditorPresetsPanel('EditorPresetsPanelContent');
  return (
    <CardContent
      data-slot="editor-presets-panel-content"
      className={cn('flex min-h-0 flex-col gap-2', className)}
      {...props}
    />
  );
}

/** The search filtering the list by a preset's label and keywords. */
function EditorPresetsPanelSearch({
  id,
  onChange,
  ...props
}: Omit<ComponentProps<typeof InputGroupInput>, 'value' | 'defaultValue'>): ReactNode {
  const { text, query, search } = useEditorPresetsPanel('EditorPresetsPanelSearch');
  const ownId = useId();
  // With no field left to clear it, a query would go on filtering the list.
  useEffect(() => () => search(''), [search]);
  return (
    <InputGroup data-slot="editor-presets-panel-search">
      <label htmlFor={id ?? ownId} className="sr-only">
        {text.search}
      </label>
      <InputGroupInput
        id={id ?? ownId}
        type="search"
        placeholder={text.search}
        {...props}
        value={query}
        onChange={(event) => {
          onChange?.(event);
          search(event.target.value);
        }}
      />
      <InputGroupAddon>
        <SearchIcon aria-hidden size={16} />
      </InputGroupAddon>
    </InputGroup>
  );
}

/**
 * The presets to pick from, one Tab stop with the menu's keys: given no children, an `EditorPresetsPanelItem` for
 * each preset the editor can hold that matches the search, or the panel's words while none does.
 */
function EditorPresetsPanelList({ children, ...props }: ComponentProps<typeof EditorMenuList>): ReactNode {
  const { text, rows, query } = useEditorPresetsPanel('EditorPresetsPanelList');
  const shown = rows.filter(({ preset }) => matches(preset, query));
  return (
    <EditorMenu data-slot="editor-presets-panel-menu" size="fill">
      {children === undefined && shown.length === 0 ? (
        <EditorMenuEmpty data-slot="editor-presets-panel-empty">{text.empty}</EditorMenuEmpty>
      ) : (
        <EditorMenuList data-slot="editor-presets-panel-list" aria-label={text.title} tabIndex={0} {...props}>
          {children ?? shown.map(({ preset }) => <EditorPresetsPanelItem key={preset.id} preset={preset} />)}
        </EditorMenuList>
      )}
    </EditorMenu>
  );
}

interface EditorPresetsPanelItemProps extends Omit<EditorMenuItemProps, 'value'> {
  /** The preset the row inserts, one of the panel's `presets`. */
  preset: BlockPreset;
}

/**
 * One preset: a click, or Enter or Space while the list has it highlighted, inserts it after the top-level block
 * holding the caret, and a drag carries it to the spot it drops on. A preset that does not fit there is still
 * dragged, and its click is refused. Given no children, it draws the preset's label and description.
 */
function EditorPresetsPanelItem({
  preset,
  className,
  children,
  onDragStart,
  onClick,
  ...props
}: EditorPresetsPanelItemProps): ReactNode {
  const { rows, insert, notAtCaretId } = useEditorPresetsPanel('EditorPresetsPanelItem');
  const clickable = rows.some((row) => row.preset === preset && row.clickable);
  return (
    <EditorMenuItem
      data-slot="editor-presets-panel-item"
      icon={preset.icon ?? LayoutPanelTopIcon}
      draggable
      aria-disabled={clickable ? undefined : true}
      aria-describedby={clickable ? undefined : notAtCaretId}
      className={cn('cn-editor-preset-item cursor-grab active:cursor-grabbing aria-disabled:opacity-60', className)}
      {...props}
      value={preset.id}
      onDragStart={(event) => {
        onDragStart?.(event);
        startPresetDrag(event.dataTransfer, preset.id);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (clickable) insert(preset.id);
      }}
    >
      {children ?? (
        <>
          <ItemTitle>{preset.label}</ItemTitle>
          {preset.description !== null && <ItemDescription>{preset.description}</ItemDescription>}
        </>
      )}
    </EditorMenuItem>
  );
}

export {
  DEFAULT_EDITOR_PRESETS_PANEL_MESSAGES,
  EditorPresetsPanel,
  EditorPresetsPanelContent,
  EditorPresetsPanelHeader,
  EditorPresetsPanelItem,
  EditorPresetsPanelList,
  EditorPresetsPanelSearch,
};
export type { EditorPresetsPanelItemProps, EditorPresetsPanelMessages, EditorPresetsPanelProps };
