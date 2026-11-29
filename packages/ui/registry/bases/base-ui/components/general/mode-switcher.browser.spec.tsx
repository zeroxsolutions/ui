import { createRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TestHost } from '../../../../../src/test/test-host';

import { ModeSwitcher } from './mode-switcher';

const button = () => page.getByRole('button');

describe('ModeSwitcher', () => {
  it.each([
    { from: 'light', to: 'dark' },
    { from: 'dark', to: 'light' },
  ] as const)('switches the host from $from to $to', async ({ from, to }) => {
    const setTheme = vi.fn();
    await render(
      <TestHost theme={from} setTheme={setTheme}>
        <ModeSwitcher />
      </TestHost>,
    );

    await userEvent.click(page.getByRole('button', { name: 'Toggle theme' }));

    expect(setTheme.mock.calls).toEqual([[to]]);
  });

  it("runs the host's handler first, which may keep the theme, and hands it the button", async () => {
    const setTheme = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    await render(
      <TestHost setTheme={setTheme}>
        <ModeSwitcher ref={ref} onClick={(event) => event.preventDefault()}>
          Changer de theme
        </ModeSwitcher>
      </TestHost>,
    );

    await userEvent.click(page.getByRole('button', { name: 'Changer de theme' }));

    expect(setTheme).not.toHaveBeenCalled();
    expect(ref.current).toBe(button().element());
  });

  it('hydrates with the disabled button the server drew, whose theme only the browser knows', async () => {
    const onRecoverableError = vi.fn();
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(
      <TestHost theme="dark">
        <ModeSwitcher />
      </TestHost>,
    );
    expect(container.querySelector('button')?.disabled).toBe(true);

    const root = hydrateRoot(
      container,
      <TestHost theme="light">
        <ModeSwitcher />
      </TestHost>,
      { onRecoverableError },
    );

    await expect.element(button()).toBeEnabled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    root.unmount();
    container.remove();
  });

  it('stays disabled while the host knows no theme', async () => {
    await render(
      <TestHost theme={null}>
        <ModeSwitcher />
      </TestHost>,
    );

    await expect.element(button()).toBeDisabled();
  });
});
