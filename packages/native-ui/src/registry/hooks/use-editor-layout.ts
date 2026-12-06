import { useWindowDimensions } from 'react-native';

/** The window width, in px, from which an editor lays its chrome out as on a tablet: the web editor's 40rem. */
const TABLET_WIDTH = 640;

/** How an editor lays its chrome out in the window as it is now. */
interface EditorLayout {
  /** `phone` below 640px wide, where a panel is a sheet; `tablet` from there, where it is a popover. */
  size: 'phone' | 'tablet';
  /** Whether what the web shows beside the editor, such as the presets or the email preview, fits beside it here. */
  sideBySide: boolean;
}

/**
 * How an editor lays out its chrome in the window, following the window as it resizes or turns: a tablet at 640px
 * and wider, and side by side only on a tablet wider than it is tall. A portrait tablet lays out as a phone does
 * beside the editor, though its panels are popovers.
 */
function useEditorLayout(): EditorLayout {
  const { width, height } = useWindowDimensions();
  const size = width >= TABLET_WIDTH ? 'tablet' : 'phone';
  return { size, sideBySide: size === 'tablet' && width > height };
}

export { useEditorLayout };
export type { EditorLayout };
