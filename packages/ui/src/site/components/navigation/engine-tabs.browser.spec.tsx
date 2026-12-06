import { Component, type ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { HostProvider, useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '../../../../registry/bases/base-ui/lib/memory-host';

import { EngineTabs, EngineTabsContent } from './engine-tabs';

/** The host's address, so a spec reads what a tab press wrote. */
function Address(): ReactNode {
  const { usePathname, useSearchParams } = useHost();
  const search = useSearchParams().toString();
  return <output>{search ? `${usePathname()}?${search}` : usePathname()}</output>;
}

/** Both engines' tabs on a page at `href`. */
function onPage(href: string) {
  return render(
    <HostProvider host={createMemoryHost({ href })}>
      <EngineTabs>
        <EngineTabsContent engine="nativewind">NativeWind setup</EngineTabsContent>
        <EngineTabsContent engine="uniwind">Uniwind setup</EngineTabsContent>
      </EngineTabs>
      <Address />
    </HostProvider>,
  );
}

/** Shows what its children threw, as an alert, in place of them. */
class Caught extends Component<{ children: ReactNode }, { message?: string }> {
  override state: { message?: string } = {};

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  override render(): ReactNode {
    return this.state.message === undefined ? this.props.children : <p role="alert">{this.state.message}</p>;
  }
}

describe('EngineTabs', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('writes &engine=uniwind beside platform=react-native and stores zui:native-engine', async () => {
    await onPage('/docs/x?platform=react-native');

    await userEvent.click(page.getByRole('tab', { name: 'Uniwind' }));

    await expect.element(page.getByRole('status')).toHaveTextContent('/docs/x?platform=react-native&engine=uniwind');
    await expect.element(page.getByText('Uniwind setup')).toBeVisible();
    expect(localStorage.getItem('zui:native-engine')).toBe('uniwind');
  });

  it('opens on the stored engine where the URL names none', async () => {
    localStorage.setItem('zui:native-engine', 'uniwind');

    await onPage('/docs/x?platform=react-native');

    await expect.element(page.getByRole('tab', { name: 'Uniwind' })).toHaveAttribute('aria-selected', 'true');
    await expect.element(page.getByText('Uniwind setup')).toBeVisible();
  });

  it('throws for a child that is neither a content part nor a list of triggers', async () => {
    render(
      <HostProvider host={createMemoryHost({ href: '/docs/x' })}>
        <Caught>
          <EngineTabs>
            <p>Stray</p>
            <EngineTabsContent engine="nativewind">NativeWind setup</EngineTabsContent>
          </EngineTabs>
        </Caught>
      </HostProvider>,
    );

    await expect.element(page.getByRole('alert')).toHaveTextContent('EngineTabs: a child names no engine');
  });
});
