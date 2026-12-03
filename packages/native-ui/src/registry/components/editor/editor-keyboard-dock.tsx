import { useCallback, useContext, useEffect, useId, useSyncExternalStore, type ReactNode } from 'react';
import type { LayoutChangeEvent, ViewProps } from 'react-native';
import { Portal } from '@rn-primitives/portal';
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { usePortalHostCheck } from '../../lib/overlay';

interface EditorKeyboardDockProps extends Omit<ViewProps, 'children'> {
  /** The `name` of the PortalHost to draw in, when it is not the app's own. */
  portalHost?: string;
  /**
   * What rides on the keyboard, such as the editor's toolbar. It is drawn in the PortalHost, so it reads none of
   * the contexts around the dock: a family part has its root's context provided again inside the dock.
   */
  children?: ReactNode;
}

/** The docks shown in one PortalHost, oldest first, each with the height it was laid out at. */
interface EditorKeyboardDockStack {
  docks: { id: string; height: number }[];
  listeners: Set<() => void>;
}

/** The stack of each PortalHost, by its name; the app's own host is ''. */
const EDITOR_KEYBOARD_DOCK_STACKS = new Map<string, EditorKeyboardDockStack>();

function editorKeyboardDockStackOf(host: string): EditorKeyboardDockStack {
  let stack = EDITOR_KEYBOARD_DOCK_STACKS.get(host);
  if (stack === undefined) {
    stack = { docks: [], listeners: new Set() };
    EDITOR_KEYBOARD_DOCK_STACKS.set(host, stack);
  }
  return stack;
}

function changeEditorKeyboardDockStack(stack: EditorKeyboardDockStack, docks: EditorKeyboardDockStack['docks']): void {
  stack.docks = docks;
  for (const listener of stack.listeners) listener();
}

/**
 * Where the dock `id` sits in its host's stack: the height of the docks shown before it, which it rides on, and
 * how it reports its own height once laid out.
 */
function useEditorKeyboardDockOffset(id: string, host: string): { offset: number; layOut(height: number): void } {
  const stack = editorKeyboardDockStackOf(host);
  useEffect(() => {
    changeEditorKeyboardDockStack(stack, [...stack.docks, { id, height: 0 }]);
    return () =>
      changeEditorKeyboardDockStack(
        stack,
        stack.docks.filter((dock) => dock.id !== id),
      );
  }, [stack, id]);
  const subscribe = useCallback(
    (listener: () => void) => {
      stack.listeners.add(listener);
      return () => {
        stack.listeners.delete(listener);
      };
    },
    [stack],
  );
  const offset = useSyncExternalStore(subscribe, () => {
    const index = stack.docks.findIndex((dock) => dock.id === id);
    return stack.docks.slice(0, Math.max(index, 0)).reduce((sum, dock) => sum + dock.height, 0);
  });
  const layOut = useCallback(
    (height: number) => {
      if (stack.docks.find((dock) => dock.id === id)?.height === height) return;
      changeEditorKeyboardDockStack(
        stack,
        stack.docks.map((dock) => (dock.id === id ? { id, height } : dock)),
      );
    },
    [stack, id],
  );
  return { offset, layOut };
}

/**
 * Draws its children in the app's PortalHost, across the bottom of the screen: on the keyboard while it is up, and
 * on the bottom safe-area inset while it is down, as an input accessory view sits. A dock drawn while another is
 * shown in the same host sits on top of it, so a panel docked while the toolbar is rides above the toolbar. It
 * leaves no room where it is drawn, so what it covers is the host's to keep clear. A screen with no
 * `SafeAreaProvider` has no inset; one with no PortalHost draws nothing, which development reports.
 */
function EditorKeyboardDock({ portalHost, style, children, ...props }: EditorKeyboardDockProps): ReactNode {
  const name = useId();
  const hostCheck = usePortalHostCheck(true, 'EditorKeyboardDock', portalHost);
  const { offset, layOut } = useEditorKeyboardDockOffset(name, portalHost ?? '');
  return (
    <Portal name={`editor-keyboard-dock-${name}`} hostName={portalHost}>
      {hostCheck}
      <EditorKeyboardDockSurface style={style} offset={offset} onLaidOut={layOut} {...props}>
        {children}
      </EditorKeyboardDockSurface>
    </Portal>
  );
}

interface EditorKeyboardDockSurfaceProps extends Omit<EditorKeyboardDockProps, 'portalHost'> {
  /** The height of the docks under this one. */
  offset: number;
  onLaidOut(height: number): void;
}

/** The dock as the PortalHost draws it, where the keyboard and the host's safe-area inset are read. */
function EditorKeyboardDockSurface({
  style,
  offset,
  onLaidOut,
  onLayout,
  children,
  ...props
}: EditorKeyboardDockSurfaceProps): ReactNode {
  // Deprecated in Reanimated 4 for react-native-keyboard-controller, which would be a new native dependency.
  const keyboard = useAnimatedKeyboard();
  const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const lift = useAnimatedStyle(() => ({ bottom: Math.max(keyboard.height.value, inset) + offset }), [inset, offset]);
  return (
    <Animated.View
      style={[{ position: 'absolute', left: 0, right: 0 }, style, lift]}
      onLayout={(event: LayoutChangeEvent) => {
        onLaidOut(event.nativeEvent.layout.height);
        onLayout?.(event);
      }}
      {...props}
    >
      {children}
    </Animated.View>
  );
}

export { EditorKeyboardDock };
export type { EditorKeyboardDockProps };
