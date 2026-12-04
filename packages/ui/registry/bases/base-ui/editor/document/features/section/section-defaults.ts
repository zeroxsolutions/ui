/**
 * What a section draws as while it sets no value: no background, a medium padding, the content's width. Picking one
 * of these stores no value, on the web's section toolbar and in a host's layout panel alike. It imports nothing, so a
 * native host reads it with none of the web editor behind it.
 */
export const SECTION_DEFAULTS = {
  background: 'none',
  padding: 'medium',
  width: 'content',
} as const;
