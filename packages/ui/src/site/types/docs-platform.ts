import type { DOCS_PLATFORMS } from '../constants/docs-platforms';

/** A platform a docs page is written for, as its `?platform=` value. */
export type DocsPlatform = (typeof DOCS_PLATFORMS)[number];
