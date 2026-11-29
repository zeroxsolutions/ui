import { createRef, type ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { DocsToc, DocsTocItem, DocsTocTitle, type DocsTocHeading } from './docs-toc';

const items: DocsTocHeading[] = [
  { title: 'Installation', url: '#installation', depth: 2 },
  { title: 'Usage', url: '#usage', depth: 2 },
];

/** A page of two headings `gap` apart, ending `tail` after the second, with its list held in view beside them. */
function Page({ gap, tail, headings = items }: { gap: string; tail: string; headings?: DocsTocHeading[] }): ReactNode {
  return (
    <>
      <div style={{ position: 'fixed', top: 0, right: 0, width: 200 }}>
        <DocsToc items={headings} />
      </div>
      <div style={{ height: '30vh' }} />
      <h2 id="installation">Installation</h2>
      <div style={{ height: gap }} />
      <h2 id="usage">Usage</h2>
      <div style={{ height: tail }} />
    </>
  );
}

const link = (name: string) => page.getByRole('link', { name });

afterEach(() => {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo(0, 0);
});

describe('DocsToc', () => {
  it('is a landmark named by its title', async () => {
    await render(<DocsToc items={items} />);

    const toc = page.getByRole('navigation', { name: 'On this page' });
    await expect.element(toc.getByRole('link', { name: 'Usage' })).toBeVisible();
  });

  it('is named by the title a host composes, or by the label it gives', async () => {
    await render(
      <>
        <DocsToc items={items}>
          <DocsTocTitle>In this chapter</DocsTocTitle>
        </DocsToc>
        <DocsToc items={items} aria-label="Headings">
          <DocsTocTitle>In this part</DocsTocTitle>
          <DocsTocItem href="#usage">Usage</DocsTocItem>
        </DocsToc>
      </>,
    );

    await expect.element(page.getByRole('navigation', { name: 'In this chapter' })).toBeVisible();
    await expect.element(page.getByRole('navigation', { name: 'Headings' })).toBeVisible();
  });

  it('marks the heading in view, and moves the mark as the reader follows a link to another', async () => {
    await render(<Page gap="150vh" tail="150vh" />);
    await expect.element(link('Installation')).toHaveAttribute('aria-current', 'location');

    await userEvent.click(link('Usage'));

    await expect.element(link('Usage')).toHaveAttribute('aria-current', 'location');
    await expect.element(link('Installation')).not.toHaveAttribute('aria-current');
  });

  it('marks the heading a link landed on, when the page ends before it can reach the top', async () => {
    // Too short to scroll the second heading to the top, so both headings stay in view after the jump.
    await render(<Page gap="40vh" tail="40vh" />);
    await expect.element(link('Installation')).toHaveAttribute('aria-current', 'location');

    await userEvent.click(link('Usage'));

    await expect.element(link('Usage')).toHaveAttribute('aria-current', 'location');
    await expect.element(link('Installation')).not.toHaveAttribute('aria-current');
  });

  it('marks the last heading scrolled past, where none is in view', async () => {
    await render(<Page gap="300vh" tail="150vh" />);
    await userEvent.click(link('Usage'));
    await expect.element(link('Usage')).toHaveAttribute('aria-current', 'location');

    await userEvent.wheel(document.documentElement, { delta: { y: -window.innerHeight * 1.5 } });

    await expect.element(link('Installation')).toHaveAttribute('aria-current', 'location');
  });

  it('marks no heading for a fragment whose escapes are not a URL, and still draws', async () => {
    window.history.replaceState(null, '', '#%E0%A4%A');

    await render(<Page gap="150vh" tail="150vh" />);

    await expect.element(link('Installation')).toHaveAttribute('aria-current', 'location');
  });

  it('hydrates with the markup the server drew, no heading marked', async () => {
    const onRecoverableError = vi.fn();
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<Page gap="150vh" tail="150vh" />);
    expect(container.querySelector('[aria-current]')).toBeNull();

    const root = hydrateRoot(container, <Page gap="150vh" tail="150vh" />, { onRecoverableError });

    await expect.element(link('Installation')).toHaveAttribute('aria-current', 'location');
    expect(onRecoverableError).not.toHaveBeenCalled();
    root.unmount();
    container.remove();
  });

  it('hands its element to a ref the host gives it', async () => {
    const ref = createRef<HTMLElement>();

    await render(<DocsToc items={items} ref={ref} />);

    expect(ref.current).toBe(page.getByRole('navigation').element());
  });

  it('draws nothing for a page with no heading', async () => {
    const { container } = await render(<DocsToc items={[]} />);

    expect(container.childElementCount).toBe(0);
  });
});
