// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { currentSiteNavItem } from '@zeroxsolutions/ui/site/lib/site-nav';

import { webNavItems } from './platform-nav';

describe('webNavItems', () => {
  it.each([
    ['/docs/editor', 'Editor'],
    ['/docs/editor/document-editor', 'Editor'],
    ['/docs/installation', 'Docs'],
    ['/docs/editor-foo', 'Docs'],
    ['/icons/base', 'Icons'],
  ])('marks the item for %s', (pathname, label) => {
    expect(currentSiteNavItem(webNavItems(), pathname)?.label).toBe(label);
  });
});
