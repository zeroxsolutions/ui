import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { Button } from '../../ui/button';
import { Spinner } from '../../ui/spinner';
import { Text } from '../../ui/text';
import { cn } from '../../lib/utils';

/**
 * Where saving stands: `default` while there are changes to save, `saving` while a save runs, `error`
 * after one failed, `attention` when the person tries to leave with changes unsaved.
 */
type UnsavedChangesToolbarState = 'default' | 'saving' | 'error' | 'attention';

interface UnsavedChangesToolbarContextValue {
  state: UnsavedChangesToolbarState;
  /** The `nativeID` of the message, which names the group. */
  messageId: string;
  /** Hands the message's text to the group, which iOS needs to name it. */
  setMessageText: (text: string) => void;
}

const UnsavedChangesToolbarContext = createContext<UnsavedChangesToolbarContextValue | null>(null);

function useUnsavedChangesToolbar(): UnsavedChangesToolbarContextValue {
  const context = useContext(UnsavedChangesToolbarContext);
  if (context === null) throw new Error('UnsavedChangesToolbar parts must be used within <UnsavedChangesToolbar>');
  return context;
}

type UnsavedChangesToolbarProps = ComponentPropsWithRef<typeof View> & {
  /** Where saving stands; `default` when omitted. */
  state?: UnsavedChangesToolbarState;
};

/**
 * A toolbar for a form that differs from its saved values, on a popover's surface, as wide as its box up to
 * `max-w-lg`. A screen reader reads it as a group named by its message, unless you pass `aria-labelledby`,
 * `aria-label` or `accessibilityLabel`. React Native reads `aria-labelledby` on Android only, so on iOS the
 * group's `accessibilityLabel` is the message's text. The caller renders it only while there are changes, places
 * it with a view of its own, such as `absolute inset-x-4 bottom-4 items-center` or the screen's header, and
 * writes every word:
 *
 *   <UnsavedChangesToolbar state={state}>
 *     <UnsavedChangesToolbarMessage>You have unsaved changes.</UnsavedChangesToolbarMessage>
 *     <UnsavedChangesToolbarActions>
 *       <UnsavedChangesToolbarReset onPress={reset}>Reset</UnsavedChangesToolbarReset>
 *       <UnsavedChangesToolbarSave onPress={save}>Save changes</UnsavedChangesToolbarSave>
 *     </UnsavedChangesToolbarActions>
 *   </UnsavedChangesToolbar>
 *
 * `error` and `attention` turn the message destructive, and `attention` the border too.
 */
function UnsavedChangesToolbar({ state = 'default', className, ...props }: UnsavedChangesToolbarProps): ReactNode {
  const messageId = useId();
  const named = props.accessibilityLabel !== undefined || props['aria-label'] !== undefined;
  const [messageText, setMessageText] = useState<string>();
  const context = useMemo(() => ({ state, messageId, setMessageText }), [state, messageId]);
  return (
    <UnsavedChangesToolbarContext.Provider value={context}>
      <View
        role="group"
        aria-labelledby={named ? undefined : messageId}
        accessibilityLabel={!named && Platform.OS === 'ios' ? messageText : undefined}
        className={cn(
          'cn-unsaved-changes-toolbar w-full flex-row items-center',
          state === 'attention' && 'cn-unsaved-changes-toolbar@state=attention',
          className,
        )}
        {...props}
      />
    </UnsavedChangesToolbarContext.Provider>
  );
}

type UnsavedChangesToolbarMessageProps = Omit<ComponentPropsWithRef<typeof Text>, 'children'> & {
  /** What the toolbar says. A string, because a screen reader reads it and the app translates it. */
  children: string;
};

/**
 * What the toolbar says, and the name of its group. It is announced through
 * AccessibilityInfo.announceForAccessibility when it first renders and, on iOS, each time it changes.
 * Android reads a change from the message's polite live region instead, which iOS does not read, so each
 * platform speaks a change once.
 * @throws {Error} when rendered outside an UnsavedChangesToolbar
 */
function UnsavedChangesToolbarMessage({ className, children, ...props }: UnsavedChangesToolbarMessageProps): ReactNode {
  const { state, messageId, setMessageText } = useUnsavedChangesToolbar();
  const mounted = useRef(false);

  useEffect(() => {
    setMessageText(children);
  }, [children, setMessageText]);

  useEffect(() => {
    const first = !mounted.current;
    mounted.current = true;
    if (first || Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(children);
  }, [children]);

  return (
    <Text
      nativeID={messageId}
      accessibilityLiveRegion="polite"
      className={cn(
        'cn-unsaved-changes-toolbar-message/text min-w-0 flex-1',
        (state === 'error' || state === 'attention') && 'text-destructive',
        className,
      )}
      {...props}
    >
      {children}
    </Text>
  );
}

/** The row holding UnsavedChangesToolbarReset and UnsavedChangesToolbarSave. */
function UnsavedChangesToolbarActions({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return (
    <View className={cn('cn-unsaved-changes-toolbar-actions shrink-0 flex-row items-center', className)} {...props} />
  );
}

type UnsavedChangesToolbarActionProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children'> & {
  /** The label, drawn in the button's text style. */
  children: string;
};

/**
 * A small ghost Button that puts the saved values back. Disabled while saving. A disabled Pressable
 * stays an accessibility element announced as dimmed, so it is not taken out of the screen reader's order.
 * @throws {Error} when rendered outside an UnsavedChangesToolbar
 */
function UnsavedChangesToolbarReset({ disabled, children, ...props }: UnsavedChangesToolbarActionProps): ReactNode {
  const { state } = useUnsavedChangesToolbar();
  return (
    <Button variant="ghost" size="sm" disabled={state === 'saving' || disabled} {...props}>
      <Text>{children}</Text>
    </Button>
  );
}

/**
 * A small Button that saves. While saving it is disabled and shows a Spinner before its children, which
 * the caller changes to say so (`Saving...`). It stays an accessibility element, announced as disabled,
 * so a screen reader's focus stays on it; the Spinner is hidden from a screen reader, which hears the
 * message instead.
 * @throws {Error} when rendered outside an UnsavedChangesToolbar
 */
function UnsavedChangesToolbarSave({ disabled, children, ...props }: UnsavedChangesToolbarActionProps): ReactNode {
  const { state } = useUnsavedChangesToolbar();
  const saving = state === 'saving';
  return (
    <Button size="sm" disabled={saving || disabled} {...props}>
      {saving && (
        <View aria-hidden>
          <Spinner />
        </View>
      )}
      <Text>{children}</Text>
    </Button>
  );
}

export {
  UnsavedChangesToolbar,
  UnsavedChangesToolbarActions,
  UnsavedChangesToolbarMessage,
  UnsavedChangesToolbarReset,
  UnsavedChangesToolbarSave,
};
export type {
  UnsavedChangesToolbarActionProps,
  UnsavedChangesToolbarMessageProps,
  UnsavedChangesToolbarProps,
  UnsavedChangesToolbarState,
};
