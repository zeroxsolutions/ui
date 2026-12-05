// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { withComponentsList } from './components-list-markdown';

describe('withComponentsList', () => {
  it("writes the components list where the page's Markdown keeps its JSX line", () => {
    const markdown = withComponentsList('# Components\n\nBefore.\n\n<ComponentsList />\n\nAfter.\n', (href) => href);
    expect(markdown).toMatch(/^# Components\n\nBefore\.\n\n## Data display\n\n- \[Chat Message\]/);
    expect(markdown).toContain('### Pager\n\n- [Text Pager](/docs/components/base/text-pager): ');
    expect(markdown).toContain('- [Document Editor](/docs/editor/document-editor): ');
    expect(markdown).toMatch(/\n\nAfter\.\n$/);
    expect(markdown).not.toContain('<ComponentsList');
  });

  it('leaves a page with no list, and one that only names it in its text, as it is', () => {
    const page = '# Page\n\nThe `<ComponentsList />` component.\n';
    expect(withComponentsList(page, (href) => href)).toBe(page);
  });
});
