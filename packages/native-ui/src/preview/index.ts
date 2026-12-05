/**
 * The screen each native preview app draws the demos in, the NativeWind and the Uniwind one alike. Both
 * open a demo the same way: by `?style=&demo=&theme=` in their web export, and by the path after `/--/`
 * in Expo Go.
 */
export { Preview } from './preview';
export type { PreviewProps } from './preview';
export type { ColorScheme } from './preview-url';
