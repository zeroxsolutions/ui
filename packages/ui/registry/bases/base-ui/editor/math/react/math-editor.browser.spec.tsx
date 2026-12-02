import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import '../../../../../../test/nova-style.css';
import { MathEditor, MathEditorSource, MathEditorToolbar } from './math-editor';

describe('MathEditor', () => {
  it('inserts a fraction into the source from a toolbar the host places', async () => {
    const onValueChange = vi.fn();
    await render(
      <div className="style-nova">
        <MathEditor defaultValue="x = " onValueChange={onValueChange}>
          <header>
            <MathEditorToolbar />
          </header>
          <MathEditorSource />
        </MathEditor>
      </div>,
    );

    await userEvent.click(page.getByRole('button', { name: 'Insert' }));
    await userEvent.click(page.getByRole('option', { name: /Fraction/ }));

    await expect.element(page.getByTestId('math-editor-source')).toHaveTextContent('x = \\frac{}{}');
    expect(onValueChange).toHaveBeenLastCalledWith('x = \\frac{}{}');
  });

  it('draws the toolbar, the source and the preview when given no parts', async () => {
    await render(
      <div className="style-nova">
        <MathEditor defaultValue="x^2" layout="split" />
      </div>,
    );

    await expect.element(page.getByTestId('math-editor-toolbar')).toBeVisible();
    await expect.element(page.getByTestId('math-editor-source')).toHaveTextContent('x^2');
    await expect.element(page.getByTestId('math-editor-preview')).toBeVisible();
  });

  it('shows the preview on its tab when laid out in tabs', async () => {
    await render(
      <div className="style-nova">
        <MathEditor defaultValue="x^2" layout="tabs" />
      </div>,
    );

    await userEvent.click(page.getByRole('tab', { name: 'Preview' }));

    await expect.element(page.getByTestId('math-editor-preview')).toBeVisible();
  });

  it('moves between the toolbar controls by the arrow keys from one Tab stop', async () => {
    await render(
      <div className="style-nova">
        <MathEditor defaultValue="x^2">
          <MathEditorToolbar />
        </MathEditor>
      </div>,
    );
    const toolbar = page.getByRole('toolbar', { name: 'Math' });

    await userEvent.tab();
    await expect.element(toolbar.getByRole('button', { name: 'Insert' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(toolbar.getByRole('button', { name: 'Export' })).toHaveFocus();
  });

  it('offers no palette and takes no typing while read-only', async () => {
    const onValueChange = vi.fn();
    await render(
      <div className="style-nova">
        <MathEditor defaultValue="x = " readOnly onValueChange={onValueChange}>
          <MathEditorToolbar />
          <MathEditorSource />
        </MathEditor>
      </div>,
    );

    await expect.element(page.getByRole('button', { name: 'Insert' })).toBeDisabled();

    await userEvent.click(page.getByTestId('math-editor-source').getByText('x ='));
    await userEvent.keyboard('{End}y');

    await expect.element(page.getByTestId('math-editor-source')).toHaveTextContent('x =');
    await expect.element(page.getByTestId('math-editor-source')).not.toHaveTextContent('x =y');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('names its root when a part is drawn outside it', () => {
    expect(() => renderToString(<MathEditorSource />)).toThrow('MathEditorSource must be inside MathEditor');
  });
});
