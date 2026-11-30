import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';

import {
  MultiFileCodeEditor,
  MultiFileCodeEditorContent,
  useMultiFileMultiFileCodeEditor,
} from './multi-file-code-editor';
import type { RoutedFile } from './file-content';

const FILES: RoutedFile[] = [
  { path: 'README.md', view: 'markdown', text: '# Readme' },
  { path: 'GUIDE.md', view: 'markdown', text: '# Guide' },
];

/** A control a host draws inside the editor that opens the guide through the editor's context. */
function OpenGuide() {
  const { setActivePath } = useMultiFileMultiFileCodeEditor();
  return (
    <button type="button" onClick={() => setActivePath('GUIDE.md')}>
      open guide
    </button>
  );
}

describe('MultiFileCodeEditor', () => {
  it('shows the file a control inside it opens, when it holds its own active file', async () => {
    await render(
      <MultiFileCodeEditor files={FILES} defaultValue="README.md">
        <OpenGuide />
        <MultiFileCodeEditorContent />
      </MultiFileCodeEditor>,
    );
    await expect.element(page.getByRole('heading', { name: 'Readme' })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'open guide' }));
    await expect.element(page.getByRole('heading', { name: 'Guide' })).toBeVisible();
  });

  it('reports the file a control opens to a host that holds the active file', async () => {
    const onValueChange = vi.fn();
    await render(
      <MultiFileCodeEditor files={FILES} value="README.md" onValueChange={onValueChange}>
        <OpenGuide />
        <MultiFileCodeEditorContent />
      </MultiFileCodeEditor>,
    );
    await userEvent.click(page.getByRole('button', { name: 'open guide' }));
    expect(onValueChange).toHaveBeenCalledWith('GUIDE.md');
    await expect.element(page.getByRole('heading', { name: 'Readme' })).toBeVisible();
  });

  it('names the field a code file is edited in by its path', async () => {
    await render(
      <MultiFileCodeEditor
        files={[{ path: 'main.ts', view: 'code', text: 'let a = 1', language: 'typescript' }]}
        value="main.ts"
      />,
    );
    await expect.element(page.getByLabelText('main.ts')).toHaveTextContent('let a = 1');
  });
});
