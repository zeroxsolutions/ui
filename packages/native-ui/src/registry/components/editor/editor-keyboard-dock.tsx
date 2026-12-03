import { useContext, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

interface EditorKeyboardDockProps extends Omit<ViewProps, 'children'> {
  /** What rides above the keyboard, such as the editor's toolbar. */
  children?: ReactNode;
}

/**
 * Holds its children above the keyboard while it is up, and above the screen's bottom safe-area inset while it is
 * down. Drawn last in a view that reaches the bottom of the screen, it grows by the keyboard's height, so what is
 * drawn above it moves up with it. A screen with no `SafeAreaProvider` has no inset.
 */
function EditorKeyboardDock({ children, ...props }: EditorKeyboardDockProps): ReactNode {
  // Deprecated in Reanimated 4 for react-native-keyboard-controller, which would be a new native dependency.
  const keyboard = useAnimatedKeyboard();
  const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const below = useAnimatedStyle(() => ({ height: Math.max(keyboard.height.value, inset) }));
  return (
    <View {...props}>
      {children}
      <Animated.View style={below} />
    </View>
  );
}

export { EditorKeyboardDock };
export type { EditorKeyboardDockProps };
