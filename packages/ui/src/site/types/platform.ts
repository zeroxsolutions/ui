import type { PLATFORM_STYLES } from '../constants/platform-styles';

/** The platform the site's pages are on, which names where a reader's style choice is kept. */
export type Platform = keyof typeof PLATFORM_STYLES;

/** A style a reader can pick on platform `P`, by its name after the engine or base prefix. */
export type PlatformStyle<P extends Platform = Platform> = (typeof PLATFORM_STYLES)[P][number];
