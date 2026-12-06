import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { HostProvider } from '../../../../registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '../../../../registry/bases/base-ui/lib/memory-host';

import type { NativeEngine } from '../../types/native-engine';
import { NativeAddCommand } from './native-add-command';

const ORIGIN = 'https://ui.zeroxsolutions.com';

/** The command under the URL tab, on a page at `href`. */
async function urlCommandAt(href: string, engine?: NativeEngine) {
  render(
    <HostProvider host={createMemoryHost({ href })}>
      <NativeAddCommand name="status-indicator" origin={ORIGIN} engine={engine} />
    </HostProvider>,
  );
  await userEvent.click(page.getByRole('tab', { name: 'URL', exact: true }));
  return page.getByText(/^pnpm dlx shadcn@latest add https:/);
}

describe('NativeAddCommand', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('names nativewind-nova where the URL names nothing', async () => {
    const command = await urlCommandAt('/docs/components/status-indicator');

    await expect
      .element(command)
      .toHaveTextContent(`pnpm dlx shadcn@latest add ${ORIGIN}/r/styles/nativewind-nova/status-indicator.json`);
  });

  it('names uniwind-lyra under ?platform=react-native&engine=uniwind&style=lyra', async () => {
    const command = await urlCommandAt(
      '/docs/components/status-indicator?platform=react-native&engine=uniwind&style=lyra',
    );

    await expect
      .element(command)
      .toHaveTextContent(`pnpm dlx shadcn@latest add ${ORIGIN}/r/styles/uniwind-lyra/status-indicator.json`);
  });

  it('names the engine it is given over the one the URL names', async () => {
    const command = await urlCommandAt(
      '/docs/components/status-indicator?platform=react-native&engine=uniwind',
      'nativewind',
    );

    await expect
      .element(command)
      .toHaveTextContent(`pnpm dlx shadcn@latest add ${ORIGIN}/r/styles/nativewind-nova/status-indicator.json`);
  });

  it('switches to the form a press chooses where the browser refuses storage', async () => {
    const setItem = Storage.prototype.setItem;
    // The runner keeps its own state in sessionStorage, so only the page's localStorage refuses.
    const refuse = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (this === localStorage) throw new DOMException('The site may not store data', 'SecurityError');
      setItem.call(this, key, value);
    });
    await render(
      <HostProvider host={createMemoryHost({ href: '/docs/components/status-indicator' })}>
        <NativeAddCommand name="status-indicator" origin={ORIGIN} />
      </HostProvider>,
    );

    await userEvent.click(page.getByRole('tab', { name: 'URL', exact: true }));

    await expect.element(page.getByRole('tab', { name: 'URL', exact: true, selected: true })).toBeVisible();
    // The form chosen while storage was refused is held for this page's life, so a press with storage back
    // stores the default and leaves the next case nothing of this one.
    refuse.mockRestore();
    await userEvent.click(page.getByRole('tab', { name: '@zui', exact: true }));
  });

  it('moves every install block on the page to the form a press chooses, and remembers it', async () => {
    const { unmount } = await render(
      <HostProvider host={createMemoryHost({ href: '/docs/components/status-indicator' })}>
        <NativeAddCommand name="status-indicator" origin={ORIGIN} />
        <NativeAddCommand name="status-indicator" origin={ORIGIN} />
      </HostProvider>,
    );

    await userEvent.click(page.getByRole('tab', { name: 'URL', exact: true }).first());

    const selected = page.getByRole('tab', { name: 'URL', exact: true, selected: true });
    await expect.poll(() => selected.elements().length).toBe(2);

    unmount();
    render(
      <HostProvider host={createMemoryHost({ href: '/docs/components/chat-message' })}>
        <NativeAddCommand name="chat-message" origin={ORIGIN} />
      </HostProvider>,
    );
    await expect.element(page.getByRole('tab', { name: 'URL', exact: true, selected: true })).toBeVisible();
  });
});
