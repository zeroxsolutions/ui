import { useContext, useState, type ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

interface EditorKeyboardDockProps extends Omit<ViewProps, 'children'> {
  /** What rides above the keyboard, such as the editor's toolbar. */
  children?: ReactNode;
}

/**
 * Holds its children on the keyboard while it is up, and on the screen's bottom safe-area inset while it is down,
 * across the bottom of the view it is drawn in, which has to reach the bottom of the screen. Where it is drawn, it
 * leaves room as tall as its children and the keyboard, so what is drawn before it can scroll clear of both. A
 * screen with no `SafeAreaProvider` has no inset.
 */
function EditorKeyboardDock({ style, onLayout, children, ...props }: EditorKeyboardDockProps): ReactNode {
  // Deprecated in Reanimated 4 for react-native-keyboard-controller, which would be a new native dependency.
  const keyboard = useAnimatedKeyboard();
  const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const [height, setHeight] = useState(0);
  const lift = useAnimatedStyle(() => ({ bottom: Math.max(keyboard.height.value, inset) }));
  const room = useAnimatedStyle(() => ({ height: height + Math.max(keyboard.height.value, inset) }));
  return (
    <>
      <Animated.View style={room} />
      <Animated.View
        style={[{ position: 'absolute', left: 0, right: 0 }, style, lift]}
        onLayout={(event) => {
          setHeight(event.nativeEvent.layout.height);
          onLayout?.(event);
        }}
        {...props}
      >
        {children}
      </Animated.View>
    </>
  );
}

export { EditorKeyboardDock };
export type { EditorKeyboardDockProps };
