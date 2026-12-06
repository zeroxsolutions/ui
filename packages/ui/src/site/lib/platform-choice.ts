import { DOCS_PLATFORMS } from '../constants/docs-platforms';
import { NATIVE_ENGINES } from '../constants/native-engines';
import type { DocsPlatform } from '../types/docs-platform';
import type { NativeEngine } from '../types/native-engine';

/** The search param the platform tabs write. */
export const PLATFORM_PARAM = 'platform';

/** The search param the engine tabs write, only while the platform is React Native. */
export const ENGINE_PARAM = 'engine';

/** Which tab every platform tab set and every engine tab set on a page selects. */
export interface PlatformChoice {
  platform: DocsPlatform;
  engine: NativeEngine;
}

/**
 * The choice a page shows: each field from the URL where it names a value in its set, else the remembered
 * one, so a pasted link opens on the tabs it was copied on. A value outside the set, a different case
 * included, is passed over.
 */
export function currentPlatformChoice(fromUrl: URLSearchParams, remembered: PlatformChoice): PlatformChoice {
  const platform = fromUrl.get(PLATFORM_PARAM);
  const engine = fromUrl.get(ENGINE_PARAM);
  return {
    platform: DOCS_PLATFORMS.find((option) => option === platform) ?? remembered.platform,
    engine: NATIVE_ENGINES.find((option) => option === engine) ?? remembered.engine,
  };
}
