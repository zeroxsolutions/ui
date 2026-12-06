/** The forms a native item's add command takes: by its `@zui` name, or by its URL for an app without that entry. */
export const NATIVE_INSTALL_FORMS = ['registry', 'url'] as const satisfies readonly string[];

/** The form a reader sees until they pick one. */
export const DEFAULT_NATIVE_INSTALL_FORM = 'registry' satisfies (typeof NATIVE_INSTALL_FORMS)[number];
