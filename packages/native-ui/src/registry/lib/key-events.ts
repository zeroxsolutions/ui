import type { NativeSyntheticEvent } from 'react-native';

/**
 * A key press as the view it was pressed in receives it: on the web, and on Android where the app has turned
 * key events on. The same shape as React Native's own `KeyDownEvent`, which 0.85 does not export.
 */
type KeyDownEvent = NativeSyntheticEvent<
  Readonly<{
    /** The key's value, such as `f` or `F` by the shift key. */
    key: string;
    /** The physical key, such as `KeyF`. */
    code: string;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    /** True while the key is held down and repeating. */
    repeat?: boolean | undefined;
    /** True inside an input method's composition. */
    isComposing?: boolean | undefined;
  }>
>;

/**
 * The key handlers a View takes at runtime, which React Native 0.85's types leave out. Spread an object of
 * this type onto the View: a spread is not checked for props the View's type lacks, so it compiles on 0.85
 * and on later versions, whose View declares them.
 */
interface KeyDownProps {
  onKeyDown?: (event: KeyDownEvent) => void;
  onKeyDownCapture?: (event: KeyDownEvent) => void;
}

export type { KeyDownEvent, KeyDownProps };
