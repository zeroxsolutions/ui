import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import '../../../../../../test/nova-style.css';
import { MermaidEditor, MermaidEditorSource, MermaidEditorToolbar } from './mermaid-editor';

const FLOWCHART = 'flowchart TD\n  A[Start] --> B{OK?}';

async function pickTemplate(label: string): Promise<void> {
  await userEvent.click(page.getByRole('combobox', { name: 'Diagram type' }));
  await userEvent.click(page.getByRole('option', { name: label }));
}

describe('MermaidEditor', () => {
  it('puts a template in the source from a toolbar the host places', async () => {
    const onValueChange = vi.fn();
    await render(
      <div className="style-nova">
        <MermaidEditor onValueChange={onValueChange}>
          <header>
            <MermaidEditorToolbar />
          </header>
          <MermaidEditorSource />
        </MermaidEditor>
      </div>,
    );

    await pickTemplate('Sequence');

    await expect.element(page.getByTestId('mermaid-editor-source')).toHaveTextContent('sequenceDiagram');
    expect(onValueChange).toHaveBeenLastCalledWith(expect.stringContaining('sequenceDiagram'));
  });

  it('draws the toolbar, the source and the preview when given no parts', async () => {
    await render(
      <div className="style-nova">
        <MermaidEditor defaultValue={FLOWCHART} layout="split" />
      </div>,
    );

    await expect.element(page.getByTestId('mermaid-editor-toolbar')).toBeVisible();
    await expect.element(page.getByTestId('mermaid-editor-source')).toHaveTextContent('flowchart TD');
    await expect.element(page.getByTestId('mermaid-editor-preview').getByTestId('diagram-canvas')).toBeVisible();
  });

  it('shows the type of the diagram its source holds', async () => {
    await render(
      <MermaidEditor defaultValue={FLOWCHART}>
        <MermaidEditorToolbar />
      </MermaidEditor>,
    );
    await expect.element(page.getByRole('combobox', { name: 'Diagram type' })).toHaveTextContent('Flowchart');
  });

  it('asks before a picked template replaces a source', async () => {
    const onValueChange = vi.fn();
    await render(
      <MermaidEditor defaultValue={FLOWCHART} onValueChange={onValueChange}>
        <MermaidEditorToolbar />
      </MermaidEditor>,
    );
    await pickTemplate('Sequence');
    await expect.element(page.getByRole('alertdialog')).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(page.getByRole('button', { name: 'Replace' }));
    expect(onValueChange).toHaveBeenCalledWith(expect.stringContaining('sequenceDiagram'));
  });

  it('offers Export only once the diagram has drawn', async () => {
    await render(
      <MermaidEditor defaultValue={FLOWCHART}>
        <MermaidEditorToolbar />
      </MermaidEditor>,
    );
    await expect.element(page.getByRole('button', { name: /export/i })).toBeDisabled();
    // The engine loads on the first render, which outlasts the default wait.
    await expect.element(page.getByRole('button', { name: /export/i }), { timeout: 15_000 }).toBeEnabled();
  });

  it('moves between the toolbar controls by the arrow keys from one Tab stop', async () => {
    await render(
      <MermaidEditor defaultValue={FLOWCHART}>
        <MermaidEditorToolbar />
      </MermaidEditor>,
    );
    const toolbar = page.getByRole('toolbar', { name: 'Diagram' });
    // Export joins the arrow-key order once the diagram has drawn.
    await expect.element(toolbar.getByRole('button', { name: /export/i }), { timeout: 15_000 }).toBeEnabled();

    await userEvent.tab();
    await expect.element(toolbar.getByRole('combobox', { name: 'Diagram type' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(toolbar.getByRole('button', { name: /export/i })).toHaveFocus();
  });

  it('offers no template while read-only', async () => {
    const onValueChange = vi.fn();
    await render(
      <MermaidEditor defaultValue={FLOWCHART} readOnly onValueChange={onValueChange}>
        <MermaidEditorToolbar />
      </MermaidEditor>,
    );

    await expect.element(page.getByRole('combobox', { name: 'Diagram type' })).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('names its root when a part is drawn outside it', () => {
    expect(() => renderToString(<MermaidEditorSource />)).toThrow('MermaidEditorSource must be inside MermaidEditor');
  });
});
