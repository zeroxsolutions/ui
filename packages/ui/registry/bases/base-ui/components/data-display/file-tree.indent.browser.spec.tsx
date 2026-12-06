import type { CSSProperties, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../../test/docs-zone.css';
import { FileTree, FileTreeGroup, FileTreeItem, FileTreeLabel } from './file-tree';

/** A folder and its file, in rows of the caller's `style`. */
const nested = (style?: CSSProperties): ReactNode => (
  <FileTree aria-label="Files" defaultExpanded={['src']}>
    <FileTreeItem value="src">
      <FileTreeLabel style={style}>
        <span>src</span>
      </FileTreeLabel>
      <FileTreeGroup>
        <FileTreeItem value="src/index.ts">
          <FileTreeLabel style={style}>
            <span>index.ts</span>
          </FileTreeLabel>
        </FileTreeItem>
      </FileTreeGroup>
    </FileTreeItem>
  </FileTree>
);

beforeEach(() => {
  document.documentElement.classList.add('style-nova');
});

afterEach(() => {
  document.documentElement.classList.remove('style-nova');
});

describe('FileTree - the indent', () => {
  it('starts a deeper item further in, whatever start the style or the caller gives the rows', async () => {
    const { rerender } = await render(nested());
    const starts = () => ['src', 'index.ts'].map((name) => page.getByText(name).element().getBoundingClientRect().left);
    const [parent, child] = starts();
    expect(child).toBeGreaterThan(parent);

    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = '.cn-file-tree-item { padding-inline-start: 50px }';
    onTestFinished(() => sheet.remove());
    expect(starts()[0]).toBeGreaterThan(parent);
    expect(starts()[1] - starts()[0]).toBeCloseTo(child - parent);

    await rerender(nested({ paddingInlineStart: 0 }));
    expect(starts()[1] - starts()[0]).toBeCloseTo(child - parent);
  });
});
