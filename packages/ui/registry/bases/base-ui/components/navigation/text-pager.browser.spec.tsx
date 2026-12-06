import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../../test/nova-style.css';
import { TestHost } from '../../../../../src/test/test-host';

import { TextPager, TextPagerNext, TextPagerPrevious } from './text-pager';

const previous = { name: 'Install', url: '/guide/install' };
const next = { name: 'Deploy', url: '/guide/deploy' };

describe('text pager', () => {
  it('links to the page before and the page after, saying which is which', async () => {
    await render(
      <TestHost>
        <TextPager previous={previous} next={next} />
      </TestHost>,
    );

    const pager = page.getByRole('navigation', { name: 'Pager' });
    await expect
      .element(pager.getByRole('link', { name: 'Previous: Install' }))
      .toHaveAttribute('href', '/guide/install');
    await expect.element(pager.getByRole('link', { name: 'Next: Deploy' })).toHaveAttribute('href', '/guide/deploy');
  });

  it('names the neighbour page in text', async () => {
    const onClick = vi.fn();
    await render(
      <TestHost>
        <TextPager>
          <TextPagerPrevious href="/guide/install" onClick={onClick}>
            Install
          </TextPagerPrevious>
        </TextPager>
      </TestHost>,
    );
    const link = page.getByRole('link', { name: 'Previous: Install' });

    await userEvent.click(link.getByText('Install', { exact: true }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('links to the one page it has', async () => {
    await render(
      <TestHost>
        <TextPager next={next} />
      </TestHost>,
    );

    await expect.poll(() => page.getByRole('link').all()).toHaveLength(1);
  });

  it("draws the host's own arrangement, in the host's words, and runs its handlers", async () => {
    const onClick = vi.fn();
    const onPointerEnter = vi.fn();
    await render(
      <TestHost>
        <TextPager>
          <TextPagerNext href="/guide/deploy" label="Suivant :" onClick={onClick} onPointerEnter={onPointerEnter}>
            Deployer
          </TextPagerNext>
        </TextPager>
      </TestHost>,
    );

    await userEvent.click(page.getByRole('link', { name: 'Suivant : Deployer' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onPointerEnter).toHaveBeenCalled();
  });

  it("is named by the host's label, which tells two on a page apart", async () => {
    await render(
      <TestHost>
        <TextPager previous={previous} aria-label="Neighbouring pages" />
        <TextPager next={next} />
      </TestHost>,
    );

    const named = page.getByRole('navigation', { name: 'Neighbouring pages' });
    await userEvent.click(named.getByRole('link', { name: 'Previous: Install' }));
    await expect.element(page.getByRole('navigation', { name: 'Pager', exact: true })).toBeVisible();
  });

  it('draws nothing for a page with no neighbour', async () => {
    const { container } = await render(
      <TestHost>
        <TextPager />
      </TestHost>,
    );

    expect(container.childElementCount).toBe(0);
  });
});
