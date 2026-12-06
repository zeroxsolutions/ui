/** The platforms a docs page is written for, each a tab of the page and a value of its `?platform=`. */
export const DOCS_PLATFORMS = ['react', 'react-native'] as const satisfies readonly string[];

/** The platform a page opens on when neither its URL nor the reader's last choice names one; written as no key. */
export const DEFAULT_DOCS_PLATFORM = 'react' satisfies (typeof DOCS_PLATFORMS)[number];

/** Each platform as its tab names it to a reader. */
export const DOCS_PLATFORM_LABELS = {
  react: 'React',
  'react-native': 'React Native',
} as const satisfies Record<(typeof DOCS_PLATFORMS)[number], string>;
