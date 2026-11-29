import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TestHost } from '../../../../../src/test/test-host';

import { LinkTabs, LinkTabsItem } from './link-tabs';

const link = (name: string) => page.getByRole('link', { name });

describe('LinkTabs', () => {
  it('marks the link to the page being read, in a landmark of its name and no tablist', async () => {
    await render(
      <TestHost pathname="/guide/v2">
        <LinkTabs aria-label="Version" variant="line">
          <LinkTabsItem href="/guide/v1">v1</LinkTabsItem>
          <LinkTabsItem href="/guide/v2">v2</LinkTabsItem>
        </LinkTabs>
      </TestHost>,
    );

    await expect.element(page.getByRole('navigation', { name: 'Version' })).toBeVisible();
    await expect.element(link('v2')).toHaveAttribute('aria-current', 'page');
    await expect.element(link('v1')).not.toHaveAttribute('aria-current');
    await expect.element(page.getByRole('tablist')).not.toBeInTheDocument();
  });

  it('marks what the host says is current, whatever the path', async () => {
    await render(
      <TestHost pathname="/web/guide">
        <LinkTabs aria-label="Platform">
          <LinkTabsItem href="/web" current>
            Web
          </LinkTabsItem>
          <LinkTabsItem href="/web/guide" current={false}>
            Guide
          </LinkTabsItem>
        </LinkTabs>
      </TestHost>,
    );

    await expect.element(link('Web')).toHaveAttribute('aria-current', 'page');
    await expect.element(link('Guide')).not.toHaveAttribute('aria-current');
  });

  it("is the host's link, or a plain anchor for a page another app serves", async () => {
    const prevented = vi.fn<(prevented: boolean) => void>();
    await render(
      <TestHost>
        <div
          onClick={(event) => {
            prevented(event.defaultPrevented);
            event.preventDefault();
          }}
        >
          <LinkTabs aria-label="Platform">
            <LinkTabsItem href="/web">Web</LinkTabsItem>
            <LinkTabsItem href="/mobile" reloadDocument>
              Mobile
            </LinkTabsItem>
          </LinkTabs>
        </div>
      </TestHost>,
    );

    await userEvent.click(link('Web'));
    await userEvent.click(link('Mobile'));

    // TestHost's link cancels the browser's own navigation, as a router does; a plain anchor leaves it.
    expect(prevented.mock.calls).toEqual([[true], [false]]);
  });

  it("carries the page's query once hydrated, over markup rendered without it", async () => {
    const onRecoverableError = vi.fn();
    const site = (search: string) => (
      <TestHost search={search}>
        <LinkTabs aria-label="Version">
          <LinkTabsItem href="/guide/v1" keepSearch>
            v1
          </LinkTabsItem>
          <LinkTabsItem href="/guide/v2">v2</LinkTabsItem>
        </LinkTabs>
      </TestHost>
    );
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(site(''));

    const root = hydrateRoot(container, site('lang=en'), { onRecoverableError });

    await expect.element(link('v1')).toHaveAttribute('href', '/guide/v1?lang=en');
    await expect.element(link('v2')).toHaveAttribute('href', '/guide/v2');
    expect(onRecoverableError).not.toHaveBeenCalled();
    root.unmount();
    container.remove();
  });
});
