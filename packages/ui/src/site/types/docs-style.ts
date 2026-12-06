import type { DOCS_STYLES } from '../constants/docs-styles';

/** A style a reader can pick, by its name after the engine or base prefix, as its `?style=` value. */
export type DocsStyle = (typeof DOCS_STYLES)[number];
