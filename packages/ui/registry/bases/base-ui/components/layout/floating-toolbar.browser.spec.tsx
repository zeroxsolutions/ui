import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { FloatingToolbar } from './floating-toolbar';

const tool = (name: string) => page.getByRole('button', { name });

describe('FloatingToolbar', () => {
  it('moves the focus between its tools with the arrow keys, Home and End', async () => {
    await render(
      <FloatingToolbar aria-label="Tools">
        <button type="button">Pen</button>
        <button type="button" disabled>
          Brush
        </button>
        <button type="button">Line</button>
        <button type="button">Text</button>
      </FloatingToolbar>,
    );
    await userEvent.click(tool('Pen'));

    await userEvent.keyboard('{ArrowRight}');
    await expect.element(tool('Line')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.element(tool('Pen')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(tool('Text')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(tool('Pen')).toHaveFocus();
  });

  it('is one Tab stop, the tool focused last', async () => {
    await render(
      <>
        <button type="button">Before</button>
        <FloatingToolbar aria-label="Tools">
          <button type="button">Pen</button>
          <button type="button">Line</button>
        </FloatingToolbar>
        <button type="button">After</button>
      </>,
    );
    await userEvent.click(tool('Line'));

    await userEvent.tab();
    await expect.element(tool('After')).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect.element(tool('Line')).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect.element(tool('Before')).toHaveFocus();
  });

  it("takes a host's link and field into its one Tab stop, the field keeping its own arrow keys", async () => {
    await render(
      <>
        <FloatingToolbar aria-label="Tools">
          <button type="button">Pen</button>
          <a href="#help">Help</a>
          <input aria-label="Size" defaultValue="12" />
        </FloatingToolbar>
        <button type="button">After</button>
      </>,
    );
    await userEvent.click(tool('Pen'));

    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('link', { name: 'Help' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('textbox', { name: 'Size' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{Home}');
    await expect.element(page.getByRole('textbox', { name: 'Size' })).toHaveFocus();

    await userEvent.click(tool('Pen'));
    await userEvent.tab();
    await expect.element(tool('After')).toHaveFocus();
  });

  it("gives its element to the host's ref, and a key the host's handler takes is the host's", async () => {
    const ref = createRef<HTMLDivElement>();
    const onFocus = vi.fn();
    await render(
      <FloatingToolbar aria-label="Tools" ref={ref} onFocus={onFocus} onKeyDown={(event) => event.preventDefault()}>
        <button type="button">Pen</button>
        <button type="button">Line</button>
      </FloatingToolbar>,
    );
    expect(ref.current).toBe(page.getByRole('toolbar', { name: 'Tools' }).element());

    await userEvent.click(tool('Pen'));
    await userEvent.keyboard('{ArrowRight}');

    expect(onFocus).toHaveBeenCalledTimes(1);
    await expect.element(tool('Pen')).toHaveFocus();
  });
});
