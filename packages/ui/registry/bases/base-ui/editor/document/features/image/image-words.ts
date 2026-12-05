/** The words the image block draws: its popover's button and fields, and an image with no address. */
export interface ImageWords {
  readonly edit: string;
  readonly address: string;
  readonly alt: string;
  readonly altPlaceholder: string;
  readonly caption: string;
  readonly link: string;
  readonly empty: string;
}

export const DEFAULT_IMAGE_WORDS: ImageWords = {
  edit: 'Edit',
  address: 'Image address',
  alt: 'Alt text',
  altPlaceholder: 'Describe the image',
  caption: 'Caption',
  link: 'Link',
  empty: 'Empty image',
};
