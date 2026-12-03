import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';

/**
 * The EAS project each engine's preview app publishes its updates to, one channel per native style, which
 * Expo Go opens a demo from: `extra.eas.projectId` in `apps/native-preview/app.json` for NativeWind and in
 * `apps/native-preview-uniwind/app.json` for Uniwind, each of which has to hold the same id. Set to
 * `null`, an engine's pages offer no way to open a demo on a phone.
 *
 * Both are `null` because the native preview is built on SDK 56 and the Expo Go in the stores opens SDK 58
 * only, so no store app opens these demos. Set them back when the preview is on the SDK the stores' Expo Go opens.
 */
export const EXPO_PROJECT_IDS: Record<NativeEngine, string | null> = {
  nativewind: null,
  uniwind: null,
};

/**
 * The Expo SDK the native preview is built on. Expo Go opens only an update built for its own SDK, so
 * this is the Expo Go a reader has to install; the spec of `expoGoUrl` fails while it differs from the
 * `expo` the workspace's catalog pins.
 */
export const EXPO_GO_SDK = 56;
