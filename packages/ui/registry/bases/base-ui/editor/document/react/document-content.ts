import { cva } from 'class-variance-authority';

/**
 * The look of a document's surface, shared by `DocumentEditorContent` and `DocumentViewer`, which draw different
 * elements: the engine's own and a plain one. `.document-editor` is the hook the editor's stylesheet scopes every
 * block's rules under. Its width comes from where it is placed, never from its content, so a code line, a formula
 * or a diagram that does not wrap scrolls in its block instead of widening the whole document.
 * @param live - true for the surface the editing engine draws, read-only included; false, the default, for the
 * static render
 */
const documentContentVariants = cva(
  'cn-editor-content cn-editor-document document-editor prose max-w-none [contain:inline-size]',
  {
    variants: {
      live: { true: 'text-base leading-relaxed focus:outline-none', false: '' },
    },
    defaultVariants: { live: false },
  },
);

export { documentContentVariants };
