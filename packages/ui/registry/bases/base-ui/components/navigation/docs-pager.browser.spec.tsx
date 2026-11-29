import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TestHost } from '../../../../../src/test/test-host';

import { DocsPager, DocsPagerNext, DocsPagerPrevious } from './docs-pager';

const previous = { name: 'Install', url: '/guide/install' };
const next = { name: 'Deploy', url: '/guide/deploy' };

describe('DocsPager', () => {
  it('links to the page before and the page after, saying which is which', async () => {
    await render(
      <TestHost>
        <DocsPager previous={previous} next={next} />
      </TestHost>,
    );

    const pager = page.getByRole('navigation', { name: 'Pager' });
    await expect
      .element(pager.getByRole('link', { name: 'Previous: Install' }))
      .toHaveAttribute('href', '/guide/install');
    await expect.element(pager.getByRole('link', { name: 'Next: Deploy' })).toHaveAttribute('href', '/guide/deploy');
  });

  it('links to the one page it has', async () => {
    await render(
      <TestHost>
        <DocsPager next={next} />
      </TestHost>,
    );

    await expect.poll(() => page.getByRole('link').all()).toHaveLength(1);
  });

  it('keeps the name of a page it draws as an arrow alone', async () => {
    await render(
      <TestHost>
        <DocsPager variant="icon" previous={previous} aria-label="Neighbouring pages" />
      </TestHost>,
    );

    await expect
      .element(
        page.getByRole('navigation', { name: 'Neighbouring pages' }).getByRole('link', { name: 'Previous: Install' }),
      )
      .toBeVisible();
  });

  it("draws the host's own arrangement, in the host's words, and runs its handlers", async () => {
    const onClick = vi.fn();
    const onPointerEnter = vi.fn();
    await render(
      <TestHost>
        <DocsPager>
          <DocsPagerNext href="/guide/deploy" label="Suivant :" onClick={onClick} onPointerEnter={onPointerEnter}>
            Deployer
          </DocsPagerNext>
        </DocsPager>
      </TestHost>,
    );

    await userEvent.click(page.getByRole('link', { name: 'Suivant : Deployer' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onPointerEnter).toHaveBeenCalled();
  });

  it('draws nothing for a page with no neighbour', async () => {
    const { container } = await render(
      <TestHost>
        <DocsPager />
      </TestHost>,
    );

    expect(container.childElementCount).toBe(0);
  });

  it('refuses a part outside it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(
      render(
        <TestHost>
          <DocsPagerPrevious href="/guide">Guide</DocsPagerPrevious>
        </TestHost>,
      ),
    ).rejects.toThrow('DocsPagerPrevious must be inside DocsPager');
  });
});
