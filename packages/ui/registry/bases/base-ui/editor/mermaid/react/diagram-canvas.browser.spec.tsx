import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import '../../../../../../test/nova-style.css';
import { DiagramCanvas } from './diagram-canvas';

const drawn = { svg: '<svg width="120" height="80"><rect width="120" height="80" /></svg>', status: 'ok' } as const;

describe('DiagramCanvas', () => {
  it('zooms in and out by its buttons', async () => {
    await render(
      <div className="style-nova h-96">
        <DiagramCanvas state={drawn} />
      </div>,
    );
    const zoom = page.getByTestId('diagram-canvas-zoom');

    await userEvent.click(page.getByRole('button', { name: 'Zoom in' }));
    await expect.element(zoom).toHaveTextContent('120%');

    await userEvent.click(page.getByRole('button', { name: 'Reset view' }));
    await expect.element(zoom).toHaveTextContent('100%');

    await userEvent.click(page.getByRole('button', { name: 'Zoom out' }));
    await expect.element(zoom).toHaveTextContent('83%');
  });

  it('zooms by the keyboard once the diagram has the focus', async () => {
    await render(
      <div className="style-nova h-96">
        <DiagramCanvas state={drawn} />
      </div>,
    );
    const zoom = page.getByTestId('diagram-canvas-zoom');

    await userEvent.tab();
    await expect.element(page.getByRole('group', { name: 'Diagram' })).toHaveFocus();

    await userEvent.keyboard('+');
    await expect.element(zoom).toHaveTextContent('120%');

    await userEvent.keyboard('0');
    await expect.element(zoom).toHaveTextContent('100%');

    await userEvent.keyboard('-');
    await expect.element(zoom).toHaveTextContent('83%');
  });
});
