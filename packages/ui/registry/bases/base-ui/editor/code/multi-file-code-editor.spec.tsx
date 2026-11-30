import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  MultiFileCodeEditor,
  MultiFileCodeEditorContent,
  MultiFileCodeEditorEmpty,
  useMultiFileMultiFileCodeEditor,
} from './multi-file-code-editor';
import type { RoutedFile } from './file-content';

// MultiFileCodeEditorContent's Markdown view renders upstream ScrollArea, which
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

describe('useMultiFileMultiFileCodeEditor', () => {
  it('throws outside a <MultiFileCodeEditor>', () => {
    function Orphan() {
      useMultiFileMultiFileCodeEditor();
      return null;
    }
    // React logs the thrown error; the assertion is what matters.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Orphan />)).toThrow('useMultiFileMultiFileCodeEditor must be inside MultiFileCodeEditor');
    vi.restoreAllMocks();
  });
});

describe('MultiFileCodeEditor', () => {
  it('renders the active file through the content pane', async () => {
    render(
      <MultiFileCodeEditor files={FILES} value="README.md">
        <MultiFileCodeEditorContent>
          <span>nothing open</span>
        </MultiFileCodeEditorContent>
      </MultiFileCodeEditor>,
    );
    await settle();
    expect(screen.getByRole('heading', { level: 1, name: 'Readme' })).toBeTruthy();
  });

  it('shows the empty state when no file is active', () => {
    render(
      <MultiFileCodeEditor files={FILES} defaultValue={undefined}>
        <MultiFileCodeEditorContent>
          <span>nothing open</span>
        </MultiFileCodeEditorContent>
      </MultiFileCodeEditor>,
    );
    expect(screen.getByText('nothing open')).toBeTruthy();
  });

  it('shows the empty part the host placed while no file is active, and nothing of it once one is', async () => {
    const editor = (value?: string) => (
      <MultiFileCodeEditor key={value} files={FILES} value={value}>
        <MultiFileCodeEditorContent>
          <MultiFileCodeEditorEmpty>Pick a file.</MultiFileCodeEditorEmpty>
        </MultiFileCodeEditorContent>
        <MultiFileCodeEditorEmpty>Nothing is open.</MultiFileCodeEditorEmpty>
      </MultiFileCodeEditor>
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
    render(<MultiFileCodeEditor files={FILES} value="README.md" />);
    await settle();
    expect(screen.getByRole('heading', { level: 1, name: 'Readme' })).toBeTruthy();
  });

  it('refuses a part drawn outside it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<MultiFileCodeEditorEmpty>Pick a file.</MultiFileCodeEditorEmpty>)).toThrow(
      'MultiFileCodeEditorEmpty must be inside MultiFileCodeEditor',
    );
    vi.restoreAllMocks();
  });
});
