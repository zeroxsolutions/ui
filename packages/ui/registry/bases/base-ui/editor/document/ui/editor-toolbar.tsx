'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { Combobox as ComboboxPrimitive } from '@base-ui/react';
import { Separator } from '@/registry/bases/base-ui/ui/separator';
import { Toggle, toggleVariants } from '@/registry/bases/base-ui/ui/toggle';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/registry/bases/base-ui/ui/tooltip';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import type { IEditor, ToolbarItem } from '@zeroxsolutions/editor-core/document/core/index';
import { createFamilyContext } from '../../shared/family-context';
import type { AnimatedIconComponent } from './chrome-icon';
import { ChromeControl } from './chrome-control';
import { useEditorChanges } from './use-editor-changes';

/** Every string the toolbar draws. */
interface EditorToolbarMessages {
  /** The toolbar's accessible name, which tells it from another toolbar on the page. */
  label: string;
}

const DEFAULT_EDITOR_TOOLBAR_MESSAGES: EditorToolbarMessages = { label: 'Formatting' };

/** What the toolbar hands the parts drawn inside it. */
interface EditorToolbarState {
  editor: IEditor;
  /** Every control is disabled, as while the editor is out of sight. */
  disabled: boolean;
}

const [EditorToolbarProvider, useEditorToolbar] = createFamilyContext<EditorToolbarState>('EditorToolbar');

type EditorToolbarProps = Omit<ComponentProps<'div'>, 'children'> & {
  editor: IEditor;
  /** The editor's contributed items, drawn when no children are given, a `sep` id opening a group after a rule. */
  items?: readonly ToolbarItem[];
  /**
   * Controls a host draws after the items, past a rule, such as an `EditorToolbarTrigger` that opens a list. They
   * join the arrow-key order.
   */
  end?: ReactNode;
  /** Disables every item and trigger, as while the editor is out of sight. */
  disabled?: boolean;
  /** The host's words for any string the toolbar draws; the rest stay English. `aria-label` names it over these. */
  messages?: Partial<EditorToolbarMessages>;
  /** The parts a host composes in place of the contributed items and `end`. */
  children?: ReactNode;
};

/** The toolbar's enabled controls, a host's own buttons included, in document order. */
function editorToolbarControls(toolbar: HTMLElement | null): HTMLElement[] {
  return [...(toolbar?.querySelectorAll<HTMLElement>('button') ?? [])].filter(
    (control) => !control.matches(':disabled'),
  );
}

const EDITOR_TOOLBAR_STEPS: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/** What makes the element `toolbar` holds a toolbar of one Tab stop. */
interface EditorToolbarKeys {
  /** The handlers the toolbar's element takes. */
  handlers: {
    onFocus(event: FocusEvent<HTMLElement>): void;
    onKeyDown(event: KeyboardEvent<HTMLElement>): void;
  };
  /** Moves the focus to the control focused last, or the first; false where the toolbar draws none. */
  enter(): boolean;
}

/**
 * One Tab stop, the control focused last, with the arrow keys, Home and End moving between the controls (WAI-ARIA
 * APG, Toolbar), for the element `toolbar` holds. A key a control's own group already moved on, by calling
 * `preventDefault`, is the group's.
 */
function useEditorToolbarKeys(toolbar: RefObject<HTMLElement | null>): EditorToolbarKeys {
  const current = useRef(0);
  const rove = (index: number): HTMLElement[] => {
    const controls = editorToolbarControls(toolbar.current);
    current.current = Math.max(0, Math.min(index, controls.length - 1));
    controls.forEach((control, at) => {
      control.tabIndex = at === current.current ? 0 : -1;
    });
    return controls;
  };
  // The controls are the host's as well as the toolbar's, so the tab order is set on the DOM after each render.
  useLayoutEffect(() => {
    rove(current.current);
  });
  return {
    handlers: {
      onFocus: (event) => {
        const index = editorToolbarControls(toolbar.current).indexOf(event.target as HTMLElement);
        if (index >= 0) rove(index);
      },
      onKeyDown: (event) => {
        // Shift, Ctrl, Alt and Meta with these keys are the platform's or the page's, not the toolbar's.
        if (event.defaultPrevented || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
        const step = EDITOR_TOOLBAR_STEPS[event.key];
        const controls = editorToolbarControls(toolbar.current);
        // A popup a control opened is a React child, so its keys arrive here too; they are its own.
        const index = controls.indexOf(event.target as HTMLElement);
        if (!step || index < 0) return;
        event.preventDefault();
        rove(step(index, controls.length))[current.current]?.focus();
      },
    },
    enter: () => {
      const control = rove(current.current)[current.current];
      control?.focus();
      return control !== undefined;
    },
  };
}

/**
 * The editor's formatting toolbar: a named toolbar of one Tab stop whose items dispatch their commands through the
 * `IEditor` facade and show `isActive(activeWhen)` as pressed, drawn again on every editor change. Given no children
 * it draws `items`, then `end` past a rule; given children it draws those, which a host composes from
 * `EditorToolbarItem`, `EditorToolbarGroup`, `EditorToolbarSeparator`, `EditorToolbarTrigger` and its own buttons.
 */
function EditorToolbar({
  editor,
  items = [],
  end,
  disabled = false,
  messages,
  className,
  children,
  ref,
  onFocus,
  onKeyDown,
  ...props
}: EditorToolbarProps): ReactNode {
  useEditorChanges(editor);
  const text = { ...DEFAULT_EDITOR_TOOLBAR_MESSAGES, ...messages };
  const toolbar = useRef<HTMLDivElement>(null);
  const { handlers } = useEditorToolbarKeys(toolbar);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      toolbar.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );

  return (
    <div
      role="toolbar"
      aria-label={text.label}
      data-slot="editor-toolbar"
      aria-disabled={disabled || undefined}
      className={cn('cn-editor-toolbar flex flex-wrap items-center bg-popover', className)}
      {...props}
      ref={attach}
      // The host's handlers run first; one that calls `preventDefault` keeps the key from the toolbar.
      onFocus={(event) => {
        onFocus?.(event);
        handlers.onFocus(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        handlers.onKeyDown(event);
      }}
    >
      <EditorToolbarProvider value={{ editor, disabled }}>
        <TooltipProvider>
          {children ?? (
            <>
              {items.map((item, index) => (
                <EditorToolbarItem key={item.id} item={item} separated={index > 0 && item.id.startsWith('sep')} />
              ))}
              {end && items.length > 0 && <EditorToolbarSeparator />}
              {end}
            </>
          )}
        </TooltipProvider>
      </EditorToolbarProvider>
    </div>
  );
}

/**
 * One contributed item: a small toggle named and shown in a tooltip by its title, pressed while
 * `isActive(activeWhen)`, running its command when pressed.
 */
function EditorToolbarItem({
  item,
  separated = false,
  className,
  ...props
}: ComponentProps<'span'> & {
  item: ToolbarItem;
  /** Draws a rule before the item, as a `sep` id asks in the contributed order. */
  separated?: boolean;
}): ReactNode {
  const { editor, disabled } = useEditorToolbar('EditorToolbarItem');
  const active = item.activeWhen ? editor.isActive(item.activeWhen) : false;
  return (
    <span data-slot="editor-toolbar-item" className={cn('contents', className)} {...props}>
      {separated && <EditorToolbarSeparator />}
      <ChromeControl
        icon={item.icon}
        fallback={item.title}
        iconSized="toolbar"
        render={(control) => (
          <Tooltip>
            <TooltipTrigger
              render={
                <Toggle
                  size="sm"
                  pressed={active}
                  disabled={disabled}
                  aria-label={item.title}
                  onPressedChange={() => editor.run(item.command, item.args)}
                  {...control}
                />
              }
            />
            <TooltipContent>{item.title}</TooltipContent>
          </Tooltip>
        )}
      />
    </span>
  );
}

/** Controls that belong together, named by the host, as a group with no name is not told apart from another. */
type EditorToolbarGroupProps = ComponentProps<'div'> & ({ 'aria-label': string } | { 'aria-labelledby': string });

/** Controls that belong together, named by the `aria-label` or `aria-labelledby` a host gives it. */
function EditorToolbarGroup({ className, ...props }: EditorToolbarGroupProps): ReactNode {
  useEditorToolbar('EditorToolbarGroup');
  return (
    <div role="group" data-slot="editor-toolbar-group" className={cn('flex items-center', className)} {...props} />
  );
}

/** The rule between two groups of controls. */
function EditorToolbarSeparator({ className, ...props }: ComponentProps<typeof Separator>): ReactNode {
  useEditorToolbar('EditorToolbarSeparator');
  return (
    <Separator
      data-slot="editor-toolbar-separator"
      orientation="vertical"
      className={cn('cn-editor-toolbar-separator data-vertical:self-center', className)}
      {...props}
    />
  );
}

type EditorToolbarTriggerProps = ComboboxPrimitive.Trigger.Props & {
  /** An animated icon component, played while the trigger holds the pointer or the focus. */
  icon: AnimatedIconComponent;
  /** Its accessible name and its tooltip. */
  label: string;
};

/**
 * The trigger of a `Combobox` placed in the toolbar, drawn as its items are: an icon at the toggle's small size,
 * named by `label` and showing it as a tooltip, disabled with the toolbar. Render it inside the `Combobox` it opens.
 */
function EditorToolbarTrigger({ icon, label, className, ...props }: EditorToolbarTriggerProps): ReactNode {
  const { disabled } = useEditorToolbar('EditorToolbarTrigger');
  return (
    <ChromeControl
      icon={icon}
      iconSized="toolbar"
      render={({ children, ...control }) => (
        <Tooltip>
          <TooltipTrigger
            render={
              <ComboboxPrimitive.Trigger
                data-slot="editor-toolbar-trigger"
                className={cn(toggleVariants({ size: 'sm' }), className)}
                // A combobox takes no name from its content.
                aria-label={label}
                disabled={disabled}
                {...props}
                {...control}
              />
            }
          >
            {children}
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      )}
    />
  );
}

export {
  DEFAULT_EDITOR_TOOLBAR_MESSAGES,
  EditorToolbar,
  EditorToolbarGroup,
  EditorToolbarItem,
  EditorToolbarSeparator,
  EditorToolbarTrigger,
  useEditorToolbarKeys,
};
export type { EditorToolbarGroupProps, EditorToolbarMessages, EditorToolbarProps, EditorToolbarTriggerProps };
