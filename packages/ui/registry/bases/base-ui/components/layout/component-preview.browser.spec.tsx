import { createRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import {
  ComponentPreview,
  ComponentPreviewDevice,
  ComponentPreviewStage,
  ComponentPreviewTheme,
  ComponentPreviewToolbar,
  type ComponentPreviewProps,
} from './component-preview';

const button = (name: string) => page.getByRole('button', { name });

const preview = (props: Partial<ComponentPreviewProps> = {}) => (
  <ComponentPreview {...props}>
    <ComponentPreviewToolbar />
    <ComponentPreviewStage>
      <p>Demo</p>
    </ComponentPreviewStage>
  </ComponentPreview>
);

describe('ComponentPreview', () => {
  it('draws the demo at the device a reader picks, telling the host', async () => {
    const onDeviceChange = vi.fn();
    await render(preview({ onDeviceChange }));
    await expect.element(button('Desktop')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(button('Tablet'));
    await userEvent.click(button('Tablet'));

    await expect.element(button('Tablet')).toHaveAttribute('aria-pressed', 'true');
    await expect.element(button('Desktop')).toHaveAttribute('aria-pressed', 'false');
    await expect.element(page.getByTestId('component-preview')).toHaveAttribute('data-device', 'tablet');
    expect(onDeviceChange.mock.calls).toEqual([['tablet']]);
  });

  it('draws the device the host holds', async () => {
    await render(preview({ device: 'mobile' }));

    await userEvent.click(button('Desktop'));

    await expect.element(button('Mobile')).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers a theme only to a host that draws one', async () => {
    const { rerender } = await render(preview());
    await expect.element(button('Toggle preview theme')).not.toBeInTheDocument();

    const onThemeChange = vi.fn();
    await rerender(preview({ theme: 'dark', onThemeChange }));
    await expect.element(button('Toggle preview theme')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(button('Toggle preview theme'));

    expect(onThemeChange.mock.calls).toEqual([['light']]);
  });

  it('hydrates with the theme unknown, as the server drew it', async () => {
    const onRecoverableError = vi.fn();
    const onThemeChange = vi.fn();
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(preview({ theme: undefined, onThemeChange }));

    const root = hydrateRoot(container, preview({ theme: 'dark', onThemeChange }), { onRecoverableError });

    await expect.element(button('Toggle preview theme')).toBeEnabled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    root.unmount();
    container.remove();
  });
});

describe('a part outside ComponentPreview', () => {
  it.each([
    ['ComponentPreviewStage', <ComponentPreviewStage>Demo</ComponentPreviewStage>],
    ['ComponentPreviewToolbar', <ComponentPreviewToolbar />],
    ['ComponentPreviewDevice', <ComponentPreviewDevice value="mobile">Phone</ComponentPreviewDevice>],
    ['ComponentPreviewTheme', <ComponentPreviewTheme>Theme</ComponentPreviewTheme>],
  ])('refuses %s', async (name, part) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(render(part)).rejects.toThrow(`${name} must be inside ComponentPreview`);
  });
});

describe('ComponentPreviewToolbar', () => {
  it('is one Tab stop whose arrow keys move between its controls', async () => {
    await render(preview({ theme: 'light', onThemeChange: vi.fn() }));
    await expect.element(page.getByRole('toolbar', { name: 'Preview' })).toBeVisible();

    await userEvent.tab();
    await expect.element(button('Desktop')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.element(button('Mobile')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(button('Toggle preview theme')).toHaveFocus();
    await userEvent.tab({ shift: true });

    await expect.element(button('Toggle preview theme')).not.toHaveFocus();
    expect(document.activeElement?.closest('[role=toolbar]')).toBeNull();
  });

  it("holds the host's own controls, which take its keys, and hands it the element", async () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    await render(
      <ComponentPreview>
        <ComponentPreviewToolbar aria-label="Demo" ref={ref} onKeyDown={onKeyDown}>
          <ComponentPreviewDevice value="mobile">Phone</ComponentPreviewDevice>
          <button type="button">Open</button>
        </ComponentPreviewToolbar>
      </ComponentPreview>,
    );

    await userEvent.click(button('Phone'));
    await userEvent.keyboard('{ArrowRight}');

    await expect.element(button('Open')).toHaveFocus();
    expect(onKeyDown).toHaveBeenCalled();
    expect(ref.current).toBe(page.getByRole('toolbar', { name: 'Demo' }).element());
  });

  it("keeps the device when the host's handler prevents the press", async () => {
    await render(
      <ComponentPreview>
        <ComponentPreviewToolbar>
          <ComponentPreviewDevice value="mobile" onClick={(event) => event.preventDefault()}>
            Phone
          </ComponentPreviewDevice>
        </ComponentPreviewToolbar>
      </ComponentPreview>,
    );

    await userEvent.click(button('Phone'));

    await expect.element(button('Phone')).toHaveAttribute('aria-pressed', 'false');
  });
});
