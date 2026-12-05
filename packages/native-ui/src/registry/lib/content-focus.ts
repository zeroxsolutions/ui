import { Platform } from 'react-native';

/**
 * Spread on a View of an editor's chrome drawn beside the content, such as its toolbar or a non-modal panel, so a
 * press on it leaves the content's focus where it was. On the web the content shares the chrome's document, and a
 * mousedown would move the focus to the control and blur the content, which moves the docked chrome mid-press; the
 * web editor's own controls keep the focus the same way. React Native types no `onMouseDown`, and React Native Web
 * passes a View's to its element. A native control does not take the focus from the WebView, so off the web it is
 * empty.
 */
const KEEPS_CONTENT_FOCUS =
  Platform.OS === 'web' ? { onMouseDown: (event: { preventDefault(): void }) => event.preventDefault() } : {};

export { KEEPS_CONTENT_FOCUS };
