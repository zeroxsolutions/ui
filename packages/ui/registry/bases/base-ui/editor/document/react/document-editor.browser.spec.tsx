import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import '../../../../../../test/nova-style.css';
import '../../styles.css';
import { standardKit } from '../features/standard/index';
import { DocumentEditor, DocumentEditorContent, DocumentEditorToolbar } from './document-editor';

const features = [standardKit()];

const content: DocJSON = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }],
};

describe('DocumentEditor', () => {
  it('runs a toolbar the host placed in its own header on the text it selected', async () => {
    await render(
      <div className="style-nova">
        <DocumentEditor features={features} content={content}>
          <header>
            <DocumentEditorToolbar />
          </header>
          <DocumentEditorContent />
          <footer>Footer</footer>
        </DocumentEditor>
      </div>,
    );
    // Playwright checks what covers the word before it moves the pointer, so a tooltip over the word stays open.
    await userEvent.hover(page.getByRole('button', { name: 'Italic' }));
    await userEvent.hover(page.getByText('Footer'));
    // On the word: the paragraph's centre is blank, where Chromium's double click selects a word only some of the time.
    await userEvent.dblClick(page.getByText('Hello'), { position: { x: 8, y: 12 } });
    await expect.poll(() => getSelection()?.toString()).toBe('Hello');

    await userEvent.click(page.getByRole('toolbar', { name: 'Formatting' }).getByRole('button', { name: 'Bold' }));

    await expect.element(page.getByRole('strong')).toHaveTextContent('Hello');
  });

  it('draws no toolbar the host placed when a host draws its chrome', async () => {
    await render(
      <div className="style-nova">
        <DocumentEditor chrome="host" features={features} content={content}>
          <header>
            <DocumentEditorToolbar />
          </header>
          <DocumentEditorContent />
        </DocumentEditor>
      </div>,
    );

    await expect.element(page.getByText('Hello')).toBeVisible();
    await expect.element(page.getByRole('toolbar')).not.toBeInTheDocument();
  });

  it('draws its content and the block menu the grip opens when given no children', async () => {
    await render(
      <div className="style-nova" style={{ padding: '0 80px' }}>
        <DocumentEditor features={features} content={content} />
      </div>,
    );
    await userEvent.hover(page.getByText('Hello'));

    await userEvent.click(page.getByRole('button', { name: 'Block handle' }));

    await expect.element(page.getByRole('menu', { name: 'Block actions' })).toBeVisible();
    await expect.element(page.getByRole('toolbar')).not.toBeInTheDocument();
  });

  it('draws a document typing cannot change when not editable', async () => {
    await render(<DocumentEditor features={features} content={content} editable={false} />);

    await userEvent.click(page.getByText('Hello'));
    await userEvent.keyboard('{End} there');

    await expect.element(page.getByTestId('document-editor-content')).toHaveTextContent(/^Hello$/);
  });

  it('names its editable surface by label, and by a new label as the host changes it', async () => {
    const view = await render(<DocumentEditor features={features} content={content} label="Trip notes" />);

    await expect.element(page.getByRole('textbox', { name: 'Trip notes' })).toBeVisible();
    await view.rerender(<DocumentEditor features={features} content={content} label="Notes du voyage" />);
    await expect.element(page.getByRole('textbox', { name: 'Notes du voyage' })).toBeVisible();
  });
});
