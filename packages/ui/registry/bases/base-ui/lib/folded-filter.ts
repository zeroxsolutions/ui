import { defaultFilter } from 'cmdk';

/** The combining accents of the Latin, Greek and Cyrillic scripts; a mark of another script is part of its letter. */
const ACCENTS = /[\u0300-\u036f]/g;

/** `text` without its accents, in one Unicode form. The d with a stroke has no decomposition, so it is named. */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(ACCENTS, '')
    .replace(/\u0111/g, 'd')
    .replace(/\u0110/g, 'D')
    .normalize('NFC');
}

/**
 * Scores `value` and its `keywords` for `search` as cmdk's own filter does, with the accents of all three set aside:
 * a reader who types none finds the words that have them, whichever Unicode form either is in.
 */
function foldedFilter(value: string, search: string, keywords?: string[]): number {
  return defaultFilter(fold(value), fold(search), keywords?.map(fold)) ?? 0;
}

export { foldedFilter };
