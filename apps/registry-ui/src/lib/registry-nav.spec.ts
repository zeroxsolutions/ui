// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { currentSiteNavItem } from '@zeroxsolutions/ui/site/lib/site-nav';

import { registryNavItems } from './registry-nav';

describe('registryNavItems', () => {
  it.each([
    ['/docs/editor', 'Editor'],
    ['/docs/editor/document-editor', 'Editor'],
    ['/docs/installation', 'Docs'],
    ['/docs/editor-foo', 'Docs'],
    ['/icons/base', 'Icons'],
  ])('marks the item for %s', (pathname, label) => {
    expect(currentSiteNavItem(registryNavItems(), pathname)?.label).toBe(label);
  });
});
