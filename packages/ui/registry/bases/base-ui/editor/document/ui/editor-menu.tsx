'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Empty, EmptyDescription } from '@/registry/bases/base-ui/ui/empty';
import { Item, ItemContent, ItemMedia } from '@/registry/bases/base-ui/ui/item';
import { ScrollArea } from '@/registry/bases/base-ui/ui/scroll-area';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { ChromeIcon } from './chrome-icon';

/** What the menu hands the parts drawn inside it. */
interface EditorMenuState {
  /** The prefix of every option's id. */
  id: string;
  /** The value of the option the keys or the pointer rest on, or null before either has. */
  highlighted: string | null;
  highlight(value: string): void;
  /** The value each drawn option stands for, by its element, which the list's keys read. */
  values: WeakMap<Element, string>;
}

const [EditorMenuProvider, useEditorMenu] = createFamilyContext<EditorMenuState>('EditorMenu');

/** The id of the option standing for `value`, unique on the page while `menu` is. */
function editorMenuOptionId(menu: string, value: string): string {
  return `${menu}-${encodeURIComponent(value)}`;
}

const editorMenuVariants = cva('flex flex-col', {
  variants: {
    size: {
      default: 'max-h-80 *:data-[slot=scroll-area-viewport]:max-h-80',
      sm: 'max-h-72 *:data-[slot=scroll-area-viewport]:max-h-72',
      /** As tall as its container leaves it, as a panel the host sizes. */
      fill: 'min-h-0',
    },
  },
  defaultVariants: { size: 'default' },
});

type EditorMenuProps = ComponentProps<typeof ScrollArea> &
  VariantProps<typeof editorMenuVariants> & {
    /**
     * The value of the highlighted option, for a menu whose keys the editor holds; unset, the menu keeps its own,
     * moved by its list's keys and the pointer.
     */
    highlighted?: string | null;
    /** Called with the value of the option the list's keys or the pointer moved to. */
    onHighlightedChange?(value: string): void;
  };

/**
 * A menu of rows to pick from, as the slash menu, a trigger's suggestions and the presets panel draw them: a scroll
 * area holding an `EditorMenuList` of `EditorMenuItem`s, or an `EditorMenuEmpty` while nothing is offered. The
 * highlighted option is the active descendant of whatever holds the focus, the list or the editor, so the focus stays
 * where it is.
 */
function EditorMenu({
  highlighted,
  onHighlightedChange,
  size,
  className,
  children,
  ...props
}: EditorMenuProps): ReactNode {
  const id = useId();
  const [own, setOwn] = useState<string | null>(null);
  const values = useRef(new WeakMap<Element, string>());
  const state: EditorMenuState = {
    id,
    highlighted: highlighted === undefined ? own : highlighted,
    highlight: (value) => {
      setOwn(value);
      onHighlightedChange?.(value);
    },
    values: values.current,
  };
  return (
    <ScrollArea data-slot="editor-menu" className={cn(editorMenuVariants({ size }), className)} {...props}>
      <EditorMenuProvider value={state}>{children}</EditorMenuProvider>
    </ScrollArea>
  );
}

const EDITOR_MENU_STEPS: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowDown: (index, count) => (index + 1) % count,
  ArrowUp: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

type EditorMenuListProps = ComponentProps<'div'> & {
  /**
   * Called with the id of the highlighted option each time it changes, and with `null` while no highlighted option is
   * drawn, so the element holding the focus can name it as its active descendant.
   */
  onActiveOptionChange?(option: string | null): void;
};

/**
 * The options, a listbox named by the `aria-label` or `aria-labelledby` a host gives it. Given a `tabIndex` it takes
 * the focus and its own keys: the arrow keys, Home and End move the highlight, Enter or Space picks the highlighted
 * option as a click does, and the highlighted option is its active descendant. A list the editor's keys drive takes
 * no focus; the editor names the option `onActiveOptionChange` reports.
 */
function EditorMenuList({
  className,
  onKeyDown,
  onFocus,
  onActiveOptionChange,
  ref,
  ...props
}: EditorMenuListProps): ReactNode {
  const { id, highlighted, highlight, values } = useEditorMenu('EditorMenuList');
  const list = useRef<HTMLDivElement>(null);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      list.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );
  const options = (): HTMLElement[] => [...(list.current?.querySelectorAll<HTMLElement>('[role=option]') ?? [])];
  const at = (): number => options().findIndex((option) => values.get(option) === highlighted);
  // The keys move the highlight without moving the list, so the highlighted option is brought into view; `nearest`
  // leaves the list still while it is already shown.
  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [highlighted]);
  // The highlight outlives an option the host stops drawing, as a filter does, so the id is read off what is drawn.
  const option = highlighted === null ? null : editorMenuOptionId(id, highlighted);
  const [drawn, setDrawn] = useState<string | null>(null);
  useLayoutEffect(() => {
    setDrawn(option !== null && options().some((element) => element.id === option) ? option : null);
  });
  const report = useRef(onActiveOptionChange);
  report.current = onActiveOptionChange;
  useEffect(() => {
    report.current?.(drawn);
    return () => report.current?.(null);
  }, [drawn]);
  const focus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event);
    const first = options()[0];
    if (event.target === list.current && at() < 0 && first) highlight(values.get(first) as string);
  };
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== list.current) return;
    if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    const found = options();
    if (found.length === 0) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      found[at()]?.click();
      return;
    }
    const step = EDITOR_MENU_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    highlight(values.get(found[step(Math.max(at(), 0), found.length)]) as string);
  };
  return (
    <div
      role="listbox"
      data-slot="editor-menu-list"
      aria-activedescendant={props.tabIndex === undefined ? undefined : (drawn ?? undefined)}
      className={cn('p-1', className)}
      {...props}
      ref={attach}
      onFocus={focus}
      onKeyDown={keyDown}
    />
  );
}

const editorMenuItemMediaVariants = cva('cn-editor-menu-media', {
  variants: {
    media: {
      /** The icon set on a tile, as a block's. */
      tile: 'cn-editor-menu-tile',
      /** The icon alone, as a person's avatar or a command's glyph. */
      glyph: 'cn-editor-menu-glyph',
    },
  },
  defaultVariants: { media: 'tile' },
});

type EditorMenuItemProps = Omit<ComponentProps<typeof Item>, 'value'> &
  VariantProps<typeof editorMenuItemMediaVariants> & {
    /** What the option stands for, unique in its menu. */
    value: string;
    /** An animated icon component, played while the option is highlighted, or any node, drawn as given. */
    icon?: unknown;
  };

/**
 * One option: its icon, then its children, such as an `ItemTitle` over an `ItemDescription`. The pointer moving onto
 * it highlights it, and a click picks it through the host's `onClick`.
 */
function EditorMenuItem({
  value,
  icon,
  media,
  className,
  children,
  onMouseMove,
  ...props
}: EditorMenuItemProps): ReactNode {
  const { id, highlighted, highlight, values } = useEditorMenu('EditorMenuItem');
  const selected = highlighted === value;
  return (
    <Item
      ref={(element: HTMLElement | null) => {
        if (element) values.set(element, value);
      }}
      id={editorMenuOptionId(id, value)}
      size="sm"
      role="option"
      aria-selected={selected}
      data-slot="editor-menu-item"
      data-highlighted={selected || undefined}
      // The browser fires mouseenter on a cursor that stays still while the list opens or scrolls under it, which
      // would take the highlight from the keys; only a move does.
      onMouseMove={(event) => {
        onMouseMove?.(event);
        highlight(value);
      }}
      className={cn('cn-editor-menu-item cursor-pointer', className)}
      {...props}
    >
      {icon != null && icon !== false && (
        <ItemMedia variant="icon" className={editorMenuItemMediaVariants({ media })}>
          <ChromeIcon icon={icon} sized="menu" active={selected} />
        </ItemMedia>
      )}
      <ItemContent className="cn-editor-menu-content">{children}</ItemContent>
    </Item>
  );
}

/** What the menu says while it offers nothing, in its children. */
function EditorMenuEmpty({ className, children, ...props }: ComponentProps<'div'>): ReactNode {
  useEditorMenu('EditorMenuEmpty');
  return (
    <div data-slot="editor-menu-empty" className={cn('p-1', className)} {...props}>
      <Empty className="cn-editor-menu-empty min-h-0">
        <EmptyDescription>{children}</EmptyDescription>
      </Empty>
    </div>
  );
}

export { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList };
export type { EditorMenuItemProps, EditorMenuListProps, EditorMenuProps };
