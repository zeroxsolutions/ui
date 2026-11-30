import { createRef, type ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import {
  MarkerTableOfContents,
  MarkerTableOfContentsItem,
  MarkerTableOfContentsTitle,
  type MarkerTableOfContentsHeading,
} from './marker-table-of-contents';

const items: MarkerTableOfContentsHeading[] = [
  { title: 'Installation', url: '#installation', depth: 2 },
  { title: 'Usage', url: '#usage', depth: 2 },
];

/** A page of two headings `gap` apart, ending `tail` after the second, with its list held in view beside them. */
function Page({
  gap,
  tail,
  headings = items,
}: {
  gap: string;
  tail: string;
  headings?: MarkerTableOfContentsHeading[];
}): ReactNode {
  return (
    <>
      <div style={{ position: 'fixed', top: 0, right: 0, width: 200 }}>
        <MarkerTableOfContents items={headings} />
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

describe('MarkerTableOfContents', () => {
  it('is a landmark named by its title', async () => {
    await render(<MarkerTableOfContents items={items} />);

    const toc = page.getByRole('navigation', { name: 'On this page' });
    await expect.element(toc.getByRole('link', { name: 'Usage' })).toBeVisible();
  });

  it('is named by the title a host composes, or by the label it gives', async () => {
    await render(
      <>
        <MarkerTableOfContents items={items}>
          <MarkerTableOfContentsTitle>In this chapter</MarkerTableOfContentsTitle>
        </MarkerTableOfContents>
        <MarkerTableOfContents items={items} aria-label="Headings">
          <MarkerTableOfContentsTitle>In this part</MarkerTableOfContentsTitle>
          <MarkerTableOfContentsItem href="#usage">Usage</MarkerTableOfContentsItem>
        </MarkerTableOfContents>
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

  describe('the first mark', () => {
    const headings: MarkerTableOfContentsHeading[] = ['one', 'two', 'three'].map((name) => ({
      title: `Heading ${name}`,
      url: `#heading-${name}`,
      depth: 2,
    }));
    /** A page of three headings all in view, whose elements are its own. */
    const body = (name: string): ReactNode => (
      <div key={name}>
        {headings.map(({ title, url }) => (
          <h2 key={url} id={url.slice(1)}>
            {title}
          </h2>
        ))}
      </div>
    );
    /** The link marked at each change of the marks under `root`, in turn. */
    function marksOf(root: Element): string[] {
      const marks: string[] = [];
      new MutationObserver((changes) => {
        for (const { target } of changes) {
          if (target instanceof Element && target.hasAttribute('aria-current')) marks.push(target.textContent);
        }
      }).observe(root, { subtree: true, attributeFilter: ['aria-current'] });
      return marks;
    }

    it('is the first heading in view, as the page loads', async () => {
      const container = document.body.appendChild(document.createElement('div'));
      const marks = marksOf(container);

      await render(
        <>
          <MarkerTableOfContents items={headings} />
          {body('one')}
        </>,
        { container },
      );
      await expect.element(link('Heading one')).toHaveAttribute('aria-current', 'location');

      expect(marks).toEqual(['Heading one']);
    });

    it('is the first heading in view, as another page takes its place', async () => {
      const { container, rerender } = await render(
        <>
          <MarkerTableOfContents items={headings} />
          {body('one')}
        </>,
      );
      await expect.element(link('Heading one')).toHaveAttribute('aria-current', 'location');
      const marks = marksOf(container);

      await rerender(
        <>
          <MarkerTableOfContents items={headings} />
          {body('two')}
        </>,
      );
      // Two frames on, the observer has reported the new page's headings.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await expect.element(link('Heading one')).toHaveAttribute('aria-current', 'location');

      expect(new Set(marks)).toEqual(new Set(['Heading one']));
    });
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

  it('follows a client navigation to a page whose headings have the same links', async () => {
    const toc = (
      <div style={{ position: 'fixed', top: 0, right: 0, width: 200 }}>
        <MarkerTableOfContents items={items} />
      </div>
    );
    const body = (name: string): ReactNode => (
      <div key={name}>
        <div style={{ height: '30vh' }} />
        <h2 id="installation">Installation of {name}</h2>
        <div style={{ height: '150vh' }} />
        <h2 id="usage">Usage of {name}</h2>
        <div style={{ height: '150vh' }} />
      </div>
    );
    const { rerender } = await render(
      <>
        {toc}
        {body('one')}
      </>,
    );
    await expect.element(link('Installation')).toHaveAttribute('aria-current', 'location');

    // The list stays mounted and is handed the same links; only the headings under it are new elements.
    await rerender(
      <>
        {toc}
        {body('two')}
      </>,
    );
    await userEvent.wheel(document.documentElement, { delta: { y: window.innerHeight * 1.5 } });
    await expect.element(link('Usage')).toHaveAttribute('aria-current', 'location');
    await userEvent.wheel(document.documentElement, { delta: { y: -window.innerHeight * 1.5 } });
    await expect.element(link('Installation')).toHaveAttribute('aria-current', 'location');
    await expect.element(link('Usage')).not.toHaveAttribute('aria-current');
  });

  it('marks a heading drawn after the list', async () => {
    const { rerender } = await render(<MarkerTableOfContents items={items} />);
    await rerender(
      <>
        <MarkerTableOfContents items={items} />
        <h2 id="usage">Usage</h2>
      </>,
    );

    await expect.element(link('Usage')).toHaveAttribute('aria-current', 'location');
  });

  it('refuses a part outside it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(render(<MarkerTableOfContentsTitle>Headings</MarkerTableOfContentsTitle>)).rejects.toThrow(
      'MarkerTableOfContentsTitle must be inside MarkerTableOfContents',
    );
    await expect(render(<MarkerTableOfContentsItem href="#usage">Usage</MarkerTableOfContentsItem>)).rejects.toThrow(
      'MarkerTableOfContentsItem must be inside MarkerTableOfContents',
    );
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

    await render(<MarkerTableOfContents items={items} ref={ref} />);

    expect(ref.current).toBe(page.getByRole('navigation').element());
  });

  it('draws nothing for a page with no heading', async () => {
    const { container } = await render(<MarkerTableOfContents items={[]} />);

    expect(container.childElementCount).toBe(0);
  });
});
