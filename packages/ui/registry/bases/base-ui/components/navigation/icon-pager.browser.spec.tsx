import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../../test/nova-style.css';
import { TestHost } from '../../../../../src/test/test-host';

import { IconPager, IconPagerNext, IconPagerPrevious } from './icon-pager';

const previous = { name: 'Install', url: '/guide/install' };
const next = { name: 'Deploy', url: '/guide/deploy' };

describe('icon pager', () => {
  it('links to the page before and the page after, saying which is which', async () => {
    await render(
      <TestHost>
        <IconPager previous={previous} next={next} />
      </TestHost>,
    );

    const pager = page.getByRole('navigation', { name: 'Pager' });
    await expect
      .element(pager.getByRole('link', { name: 'Previous: Install' }))
      .toHaveAttribute('href', '/guide/install');
    await expect.element(pager.getByRole('link', { name: 'Next: Deploy' })).toHaveAttribute('href', '/guide/deploy');
  });

  it('names it only to assistive tech', async () => {
    const onClick = vi.fn();
    await render(
      <TestHost>
        <IconPager>
          <IconPagerPrevious href="/guide/install" onClick={onClick}>
            Install
          </IconPagerPrevious>
        </IconPager>
      </TestHost>,
    );
    const link = page.getByRole('link', { name: 'Previous: Install' });

    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);

    // A press finds the name nowhere on the screen.
    await expect(userEvent.click(link.getByText('Install', { exact: true }), { timeout: 500 })).rejects.toThrow(
      /Timeout/,
    );
  });

  it('links to the one page it has', async () => {
    await render(
      <TestHost>
        <IconPager next={next} />
      </TestHost>,
    );

    await expect.poll(() => page.getByRole('link').all()).toHaveLength(1);
  });

  it("draws the host's own arrangement, in the host's words, and runs its handlers", async () => {
    const onClick = vi.fn();
    const onPointerEnter = vi.fn();
    await render(
      <TestHost>
        <IconPager>
          <IconPagerNext href="/guide/deploy" label="Suivant :" onClick={onClick} onPointerEnter={onPointerEnter}>
            Deployer
          </IconPagerNext>
        </IconPager>
      </TestHost>,
    );

    await userEvent.click(page.getByRole('link', { name: 'Suivant : Deployer' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onPointerEnter).toHaveBeenCalled();
  });

  it("is named by the host's label, which tells two on a page apart", async () => {
    await render(
      <TestHost>
        <IconPager previous={previous} aria-label="Neighbouring pages" />
        <IconPager next={next} />
      </TestHost>,
    );

    const named = page.getByRole('navigation', { name: 'Neighbouring pages' });
    await userEvent.click(named.getByRole('link', { name: 'Previous: Install' }));
    await expect.element(page.getByRole('navigation', { name: 'Pager', exact: true })).toBeVisible();
  });

  it('draws nothing for a page with no neighbour', async () => {
    const { container } = await render(
      <TestHost>
        <IconPager />
      </TestHost>,
    );

    expect(container.childElementCount).toBe(0);
  });
});
