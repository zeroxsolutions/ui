import { useContext, useId, type ReactNode } from 'react';
import type { ViewProps } from 'react-native';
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

/**
 * Draws its children in the app's PortalHost, across the bottom of the screen: on the keyboard while it is up, and
 * on the bottom safe-area inset while it is down, as an input accessory view sits. It leaves no room where it is
 * drawn, so what it covers is the host's to keep clear. A screen with no `SafeAreaProvider` has no inset; one with
 * no PortalHost draws nothing, which development reports.
 */
function EditorKeyboardDock({ portalHost, style, children, ...props }: EditorKeyboardDockProps): ReactNode {
  const name = useId();
  const hostCheck = usePortalHostCheck(true, 'EditorKeyboardDock', portalHost);
  return (
    <Portal name={`editor-keyboard-dock-${name}`} hostName={portalHost}>
      {hostCheck}
      <EditorKeyboardDockSurface style={style} {...props}>
        {children}
      </EditorKeyboardDockSurface>
    </Portal>
  );
}

/** The dock as the PortalHost draws it, where the keyboard and the host's safe-area inset are read. */
function EditorKeyboardDockSurface({
  style,
  children,
  ...props
}: Omit<EditorKeyboardDockProps, 'portalHost'>): ReactNode {
  // Deprecated in Reanimated 4 for react-native-keyboard-controller, which would be a new native dependency.
  const keyboard = useAnimatedKeyboard();
  const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const lift = useAnimatedStyle(() => ({ bottom: Math.max(keyboard.height.value, inset) }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0 }, style, lift]} {...props}>
      {children}
    </Animated.View>
  );
}

export { EditorKeyboardDock };
export type { EditorKeyboardDockProps };
