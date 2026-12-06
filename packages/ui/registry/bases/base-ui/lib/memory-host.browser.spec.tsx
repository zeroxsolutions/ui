import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { HostProvider, useHost } from './host-provider';
import { createMemoryHost } from './memory-host';

function Page() {
  const { Link, usePathname, useSearchParams, useTheme } = useHost();
  const { theme, setTheme } = useTheme();
  return (
    <>
      <Link href="/guide/install?lang=en">Install</Link>
      <button onClick={() => setTheme('dark')}>Dark</button>
      <output>{`${usePathname()} ${useSearchParams().get('lang')} ${theme}`}</output>
    </>
  );
}

describe('createMemoryHost', () => {
  it('moves its address with a followed link, and its theme with a set one', async () => {
    await render(
      <HostProvider host={createMemoryHost({ href: '/guide?lang=fr' })}>
        <Page />
      </HostProvider>,
    );
    await expect.element(page.getByRole('status')).toHaveTextContent('/guide fr light');

    await userEvent.click(page.getByRole('link', { name: 'Install' }));
    await userEvent.click(page.getByRole('button', { name: 'Dark' }));

    await expect.element(page.getByRole('status')).toHaveTextContent('/guide/install en dark');
  });

  it('leaves the page around it where it is, so its link names no address nothing serves', async () => {
    await render(
      <HostProvider host={createMemoryHost()}>
        <Page />
      </HostProvider>,
    );

    await expect
      .element(page.getByRole('link', { name: 'Install' }))
      .toHaveAttribute('href', '#/guide/install?lang=en');
  });
});
