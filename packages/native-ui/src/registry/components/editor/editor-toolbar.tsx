import type { ReactNode } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import type { MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { createFamilyContext } from '../../lib/family-context';
import { cn } from '../../lib/utils';
import { Button, type ButtonProps } from '../../ui/button';
import { Separator, type SeparatorProps } from '../../ui/separator';
import { Toggle } from '../../ui/toggle';

/** What the toolbar hands the parts drawn inside it. */
interface EditorToolbarState {
  /** Every control is disabled, as while the editor takes no typing. */
  disabled: boolean;
}

const [EditorToolbarProvider, useEditorToolbar] = createFamilyContext<EditorToolbarState>('EditorToolbar');

/**
 * On the web, where the content shares the toolbar's document, a mousedown on a control would move the focus to it
 * and blur the content, losing the press as the toolbar moves; the web editor's own controls keep the focus the
 * same way. React Native types no `onMouseDown`, and React Native Web passes a View's to its element. A native
 * control does not take the focus from the WebView, so native draws the toolbar as it is.
 */
const KEEPS_CONTENT_FOCUS =
  Platform.OS === 'web' ? { onMouseDown: (event: { preventDefault(): void }) => event.preventDefault() } : {};

interface EditorToolbarProps extends Omit<ViewProps, 'children'> {
  /** The toolbar's accessible name, which tells it from another toolbar on the screen. */
  label: string;
  /** Disables every item and trigger. */
  disabled?: boolean;
  /** The items, groups, separators and triggers the toolbar holds. */
  children?: ReactNode;
}

/**
 * The editor's formatting toolbar: a group named by `label`, drawn as the web's editor toolbar, around the parts a
 * host composes from `EditorToolbarItem`, `EditorToolbarGroup`, `EditorToolbarSeparator` and
 * `EditorToolbarTrigger`. Each control is a stop of its own: a View cannot find the controls inside it, so it takes
 * no arrow keys and claims no `toolbar` role.
 */
function EditorToolbar({ label, disabled = false, className, children, ...props }: EditorToolbarProps): ReactNode {
  return (
    <View
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cn('cn-editor-toolbar cn-editor-toolbar-surface flex-row flex-wrap items-center', className)}
      {...KEEPS_CONTENT_FOCUS}
      {...props}
    >
      <EditorToolbarProvider value={{ disabled }}>{children}</EditorToolbarProvider>
    </View>
  );
}

interface EditorToolbarItemProps {
  /** The item as the content reports it: its name, whether it holds at the caret, and whether it can run. */
  item: MenuItemSnapshot;
  /** Runs the item's command. */
  onPress(): void;
  /** The item's icon. */
  children?: ReactNode;
}

/**
 * One command of the toolbar: a small toggle named by the item's label, pressed while the item is active at the
 * caret, disabled while it cannot run.
 */
function EditorToolbarItem({ item, onPress, children }: EditorToolbarItemProps): ReactNode {
  const { disabled } = useEditorToolbar('EditorToolbarItem');
  return (
    <Toggle
      size="sm"
      pressed={item.active ?? false}
      disabled={disabled || !item.can}
      aria-label={item.label}
      onPressedChange={() => onPress()}
    >
      {children}
    </Toggle>
  );
}

/** Controls that belong together, named by the host, as a group with no name is not told apart from another. */
type EditorToolbarGroupProps = ViewProps & ({ 'aria-label': string } | { 'aria-labelledby': string });

/** Controls that belong together, named by the `aria-label` or `aria-labelledby` a host gives it. */
function EditorToolbarGroup({ className, ...props }: EditorToolbarGroupProps): ReactNode {
  useEditorToolbar('EditorToolbarGroup');
  return <View role="group" className={cn('flex-row items-center', className)} {...props} />;
}

/** The rule between two groups of controls, announced as a separator, as the web's is. */
function EditorToolbarSeparator({ className, ...props }: SeparatorProps): ReactNode {
  useEditorToolbar('EditorToolbarSeparator');
  return (
    <Separator
      orientation="vertical"
      decorative={false}
      className={cn('cn-editor-toolbar-separator', className)}
      {...props}
    />
  );
}

type EditorToolbarTriggerProps = Omit<ButtonProps, 'variant' | 'size' | 'aria-label'> & {
  /** Its accessible name. */
  label: string;
  /** The icon it draws. */
  children?: ReactNode;
};

/** A control of the toolbar that opens a panel, such as the colours, named by `label` and disabled with the toolbar. */
function EditorToolbarTrigger({ label, disabled, children, ...props }: EditorToolbarTriggerProps): ReactNode {
  const toolbar = useEditorToolbar('EditorToolbarTrigger');
  return (
    <Button variant="ghost" size="icon-sm" aria-label={label} disabled={toolbar.disabled || disabled} {...props}>
      {children}
    </Button>
  );
}

export { EditorToolbar, EditorToolbarGroup, EditorToolbarItem, EditorToolbarSeparator, EditorToolbarTrigger };
export type { EditorToolbarGroupProps, EditorToolbarItemProps, EditorToolbarProps, EditorToolbarTriggerProps };
