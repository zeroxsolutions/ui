import { Component, type ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { type Host, HostProvider, useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { createMemoryHost } from '../../../../registry/bases/base-ui/lib/memory-host';

import { EngineTabs, EngineTabsContent } from './engine-tabs';
import { PlatformTabs, PlatformTabsContent, PlatformTabsList, PlatformTabsTrigger } from './platform-tabs';

/** The host's address, so a spec reads what a tab press wrote. */
function Address(): ReactNode {
  const { usePathname, useSearchParams } = useHost();
  const search = useSearchParams().toString();
  return <output>{search ? `${usePathname()}?${search}` : usePathname()}</output>;
}

/** `children` on a page at `href`. */
function onPage(href: string, children: ReactNode) {
  return render(
    <HostProvider host={createMemoryHost({ href })}>
      {children}
      <Address />
    </HostProvider>,
  );
}

/**
 * A host at `href` that records each address a tab press writes, hash included, and reads it back only on `land()`,
 * as a router whose navigation is a transition reads it back a beat after the press.
 */
function laggingHost(href: string): { host: Host; written: string[]; land(): void } {
  const memory = createMemoryHost({ href });
  const written: string[] = [];
  const unread: string[] = [];
  return {
    host: {
      ...memory,
      replace: (to) => {
        written.push(to);
        unread.push(to);
      },
    },
    written,
    land: () => {
      for (const to of unread.splice(0)) memory.replace(to);
    },
  };
}

function BothPlatforms({ name = '' }: { name?: string }): ReactNode {
  return (
    <PlatformTabs>
      <PlatformTabsContent platform="react">React install{name}</PlatformTabsContent>
      <PlatformTabsContent platform="react-native">Native install{name}</PlatformTabsContent>
    </PlatformTabs>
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

const tab = (name: string) => page.getByRole('tab', { name, exact: true });

describe('PlatformTabs', () => {
  afterEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  });

  it('opens on React with both panels in the document', async () => {
    await onPage('/docs/x', <BothPlatforms />);

    await expect.element(tab('React')).toHaveAttribute('aria-selected', 'true');
    await expect.element(page.getByText('React install')).toBeVisible();
    await expect.element(page.getByText('Native install')).toBeInTheDocument();
    await expect.element(page.getByText('Native install')).not.toBeVisible();
  });

  it('writes ?platform=react-native on React Native and stores it under zui:platform', async () => {
    await onPage('/docs/x?style=lyra', <BothPlatforms />);

    await userEvent.click(tab('React Native'));

    await expect.element(page.getByRole('status')).toHaveTextContent('/docs/x?style=lyra&platform=react-native');
    await expect.element(page.getByText('Native install')).toBeVisible();
    expect(localStorage.getItem('zui:platform')).toBe('react-native');
  });

  it('moves every tab set on the page together', async () => {
    await onPage(
      '/docs/x',
      <>
        <BothPlatforms name=" 1" />
        <BothPlatforms name=" 2" />
      </>,
    );

    await userEvent.click(tab('React Native').first());

    await expect.element(page.getByText('Native install 1')).toBeVisible();
    await expect.element(page.getByText('Native install 2')).toBeVisible();
  });

  it('opens on the URL platform over the stored one', async () => {
    localStorage.setItem('zui:platform', 'react-native');

    await onPage('/docs/x?platform=react', <BothPlatforms />);

    await expect.element(tab('React')).toHaveAttribute('aria-selected', 'true');
    await expect.element(page.getByText('React install')).toBeVisible();
  });

  it('shows the React Native panel of a set that holds it alone while the choice is React', async () => {
    await onPage(
      '/docs/x',
      <PlatformTabs>
        <PlatformTabsContent platform="react-native">Native usage</PlatformTabsContent>
      </PlatformTabs>,
    );

    await expect.element(page.getByText('Native usage')).toBeVisible();
    await expect.element(tab('React Native')).toHaveAttribute('aria-selected', 'true');
    await expect.element(page.getByRole('status')).toHaveTextContent(/^\/docs\/x$/);
  });

  it('writes platform=react-native beside the engine pressed in a set that holds React Native alone', async () => {
    await onPage(
      '/docs/x',
      <PlatformTabs>
        <PlatformTabsContent platform="react-native">
          <EngineTabs>
            <EngineTabsContent engine="nativewind">NativeWind usage</EngineTabsContent>
            <EngineTabsContent engine="uniwind">Uniwind usage</EngineTabsContent>
          </EngineTabs>
        </PlatformTabsContent>
      </PlatformTabs>,
    );

    await userEvent.click(tab('Uniwind'));

    await expect.element(page.getByRole('status')).toHaveTextContent('/docs/x?platform=react-native&engine=uniwind');
    await expect.element(page.getByText('Uniwind usage')).toBeVisible();
  });

  it('throws for a child that is neither a content part nor a list of triggers', async () => {
    await onPage(
      '/docs/x',
      <Caught>
        <PlatformTabs>
          <p>Stray</p>
          <PlatformTabsContent platform="react">React install</PlatformTabsContent>
        </PlatformTabs>
      </Caught>,
    );

    await expect.element(page.getByRole('alert')).toHaveTextContent('PlatformTabs: a child names no platform');
  });

  it('draws the list it is given in place of its own', async () => {
    await onPage(
      '/docs/x',
      <PlatformTabs>
        <PlatformTabsList>
          <PlatformTabsTrigger platform="react">Web</PlatformTabsTrigger>
          <PlatformTabsTrigger platform="react-native">Mobile</PlatformTabsTrigger>
        </PlatformTabsList>
        <PlatformTabsContent platform="react">React install</PlatformTabsContent>
        <PlatformTabsContent platform="react-native">Native install</PlatformTabsContent>
      </PlatformTabs>,
    );

    await expect.element(tab('Web')).toHaveAttribute('aria-selected', 'true');
    await expect.element(page.getByRole('tab')).toHaveLength(2);
  });

  it('draws the page under a hash that is no valid escape, such as #%', async () => {
    window.history.replaceState(null, '', '#%');

    await onPage(
      '/docs/x',
      <Caught>
        <BothPlatforms />
      </Caught>,
    );

    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
    await expect.element(tab('React')).toHaveAttribute('aria-selected', 'true');
  });

  it('drops the hash on a press that hides the heading it names, and keeps one the press leaves shown', async () => {
    window.history.replaceState(null, '', '#native-step');
    const { host, written, land } = laggingHost('/docs/x?platform=react-native');
    render(
      <HostProvider host={host}>
        <h2 id="intro">Intro</h2>
        <PlatformTabs>
          <PlatformTabsContent platform="react">React install</PlatformTabsContent>
          <PlatformTabsContent platform="react-native">
            <h2 id="native-step">Native step</h2>
          </PlatformTabsContent>
        </PlatformTabs>
      </HostProvider>,
    );

    await userEvent.click(tab('React'));
    await expect.poll(() => written.at(-1)).toBe('/docs/x');
    land();
    window.history.replaceState(null, '', '#intro');
    await userEvent.click(tab('React Native'));

    await expect.poll(() => written.at(-1)).toBe('/docs/x?platform=react-native#intro');
  });

  it('moves every tab set on a press before the host reads the URL back', async () => {
    const { host } = laggingHost('/docs/x?platform=react-native');
    render(
      <HostProvider host={host}>
        <BothPlatforms name=" one" />
        <BothPlatforms name=" two" />
      </HostProvider>,
    );

    await userEvent.click(tab('React').first());

    await expect.element(page.getByText('React install one')).toBeVisible();
    await expect.element(page.getByText('React install two')).toBeVisible();
  });

  it('keeps the field a press wrote when a second press comes before the host reads the first', async () => {
    const { host, land } = laggingHost('/docs/x?platform=react');
    render(
      <HostProvider host={host}>
        <PlatformTabs>
          <PlatformTabsContent platform="react">React install</PlatformTabsContent>
          <PlatformTabsContent platform="react-native">
            <EngineTabs>
              <EngineTabsContent engine="nativewind">NativeWind setup</EngineTabsContent>
              <EngineTabsContent engine="uniwind">Uniwind setup</EngineTabsContent>
            </EngineTabs>
          </PlatformTabsContent>
        </PlatformTabs>
        <Address />
      </HostProvider>,
    );

    await userEvent.click(tab('React Native'));
    await userEvent.click(tab('Uniwind'));
    land();

    await expect.element(page.getByRole('status')).toHaveTextContent(/[?&]platform=react-native\b/);
    await expect.element(page.getByRole('status')).toHaveTextContent(/[?&]engine=uniwind\b/);
  });
});
