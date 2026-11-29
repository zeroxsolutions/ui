import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CodeEditor, CodeEditorContent, CodeEditorEmpty, useCodeEditor } from './code-editor';
import type { RoutedFile } from './file-content';

// CodeEditorContent's Markdown view renders upstream ScrollArea, which
// measures its viewport in a `queueMicrotask` its layout effect schedules
// on mount, outside of `render`'s own act() batch — awaiting a no-op act()
// settles it before the test's assertions run.
async function settle(): Promise<void> {
  await act(async () => {});
}

afterEach(() => {
  cleanup();
});

const FILES: RoutedFile[] = [
  { path: 'README.md', view: 'markdown', text: '# Readme' },
  { path: 'GUIDE.md', view: 'markdown', text: '# Guide' },
];

describe('useCodeEditor', () => {
  it('throws outside a <CodeEditor>', () => {
    function Orphan() {
      useCodeEditor();
      return null;
    }
    // React logs the thrown error; the assertion is what matters.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Orphan />)).toThrow('useCodeEditor must be inside CodeEditor');
    vi.restoreAllMocks();
  });
});

describe('CodeEditor', () => {
  it('renders the active file through the content pane', async () => {
    render(
      <CodeEditor files={FILES} value="README.md">
        <CodeEditorContent>
          <span>nothing open</span>
        </CodeEditorContent>
      </CodeEditor>,
    );
    await settle();
    expect(screen.getByRole('heading', { level: 1, name: 'Readme' })).toBeTruthy();
  });

  it('shows the empty state when no file is active', () => {
    render(
      <CodeEditor files={FILES} defaultValue={undefined}>
        <CodeEditorContent>
          <span>nothing open</span>
        </CodeEditorContent>
      </CodeEditor>,
    );
    expect(screen.getByText('nothing open')).toBeTruthy();
  });

  it('shows the empty part the host placed while no file is active, and nothing of it once one is', async () => {
    const editor = (value?: string) => (
      <CodeEditor key={value} files={FILES} value={value}>
        <CodeEditorContent>
          <CodeEditorEmpty>Pick a file.</CodeEditorEmpty>
        </CodeEditorContent>
        <CodeEditorEmpty>Nothing is open.</CodeEditorEmpty>
      </CodeEditor>
    );
    const { rerender } = render(editor());
    expect(screen.getByText('Pick a file.')).toBeTruthy();
    expect(screen.getByText('Nothing is open.')).toBeTruthy();

    rerender(editor('README.md'));
    await settle();
    expect(screen.getByRole('heading', { level: 1, name: 'Readme' })).toBeTruthy();
    expect(screen.queryByText('Nothing is open.')).toBeNull();
  });

  it('draws the content pane when the host places no part', async () => {
    render(<CodeEditor files={FILES} value="README.md" />);
    await settle();
    expect(screen.getByRole('heading', { level: 1, name: 'Readme' })).toBeTruthy();
  });

  it('refuses a part drawn outside it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CodeEditorEmpty>Pick a file.</CodeEditorEmpty>)).toThrow(
      'CodeEditorEmpty must be inside CodeEditor',
    );
    vi.restoreAllMocks();
  });
});
