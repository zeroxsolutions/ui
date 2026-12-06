import { describe, expect, it } from 'vitest';

import { foldedFilter } from './folded-filter';

// Vietnamese words by code point, so the Unicode form each case is about is the one written here.
/** "Huong dan" with its accents, composed. */
const GUIDE = 'H\u01b0\u1edbng d\u1eabn';
/** "Dang nhap" with its accents, whose first letter has no decomposition. */
const SIGN_IN = '\u0110\u0103ng nh\u1eadp';

describe('foldedFilter', () => {
  it.each([
    { what: 'words typed without their accents', value: GUIDE, search: 'huong dan' },
    { what: 'words typed with their accents', value: GUIDE, search: GUIDE.toLowerCase() },
    { what: 'a composed query in decomposed words', value: GUIDE.normalize('NFD'), search: GUIDE },
    { what: 'a decomposed query in composed words', value: GUIDE, search: GUIDE.normalize('NFD') },
    { what: 'a d typed for a d with a stroke', value: SIGN_IN, search: 'dang nhap' },
    { what: 'a d with a stroke, in either case', value: SIGN_IN, search: '\u0111\u0103ng nh\u1eadp' },
    { what: 'an accented query in plain words', value: 'Huong dan', search: GUIDE },
    { what: 'part of a word', value: GUIDE, search: 'huo' },
    { what: 'words with no accent', value: 'Install the client', search: 'client' },
  ])('finds $what', ({ value, search }) => {
    expect(foldedFilter(value, search)).toBeGreaterThan(0);
  });

  it('finds a keyword typed without its accents', () => {
    expect(foldedFilter('Guide', 'huong dan', [GUIDE])).toBeGreaterThan(0);
  });

  it.each([
    { value: GUIDE, search: 'zebra' },
    { value: GUIDE, search: SIGN_IN },
  ])('does not find "$search" in "$value"', ({ value, search }) => {
    expect(foldedFilter(value, search)).toBe(0);
  });

  it('keeps a mark that is no accent, which a Japanese word is told apart by', () => {
    // KA, and GA as KA and its voiced mark.
    expect(foldedFilter('\u304b', '\u304c')).toBe(0);
    expect(foldedFilter('\u304c', '\u304b')).toBe(0);
  });
});
