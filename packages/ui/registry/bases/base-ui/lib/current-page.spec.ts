import { describe, expect, it } from 'vitest';

import { currentSection, isCurrentPage } from './current-page';

describe('isCurrentPage', () => {
  it('reads past a query, a fragment and a trailing slash', () => {
    expect(isCurrentPage('/guide/?lang=en#start', '/guide')).toBe(true);
    expect(isCurrentPage('/', '/')).toBe(true);
  });

  it("is never another site's page, whose path matches or not", () => {
    expect(isCurrentPage('https://example.com/guide', '/guide')).toBe(false);
  });

  it('is not a page under it', () => {
    expect(isCurrentPage('/guide', '/guide/install')).toBe(false);
  });
});

describe('currentSection', () => {
  it('is the deepest section the page is in, wherever it is listed', () => {
    expect(currentSection(['/docs/api', '/docs'], '/docs/api/client')).toBe('/docs/api');
    expect(currentSection(['/docs', '/docs/api'], '/docs/api/client')).toBe('/docs/api');
  });

  it('is no section whose path only begins with the same letters', () => {
    expect(currentSection(['/docs'], '/docs-archive')).toBeUndefined();
  });

  it('is the home page on the home page alone', () => {
    expect(currentSection(['/'], '/')).toBe('/');
    expect(currentSection(['/'], '/docs')).toBeUndefined();
  });
});
