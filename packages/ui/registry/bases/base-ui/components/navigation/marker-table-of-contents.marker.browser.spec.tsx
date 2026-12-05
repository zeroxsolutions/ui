import { Profiler, useState, type CSSProperties, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../../test/docs-zone.css';
import {
  MarkerTableOfContents,
  MarkerTableOfContentsItem,
  MarkerTableOfContentsTitle,
} from './marker-table-of-contents';

const items = ['one', 'two', 'three'].map((name) => ({ title: `Heading ${name}`, url: `#${name}`, depth: 2 }));

interface TocProps {
  /** The size the host gives the list's column, and the list's own properties. */
  column?: CSSProperties;
  list?: CSSProperties;
  title?: ReactNode;
  /** The marked heading's name in the list. */
  name?: ReactNode;
}

/** A list that marks its second heading, the one heading its page draws. */
function Toc({ column, list, title = 'On this page', name = 'Heading two' }: TocProps): ReactNode {
  return (
    <>
      <div style={{ width: 200, ...column }}>
        <MarkerTableOfContents items={items} style={list}>
          <MarkerTableOfContentsTitle>{title}</MarkerTableOfContentsTitle>
          <MarkerTableOfContentsItem href="#one">Heading one</MarkerTableOfContentsItem>
          <MarkerTableOfContentsItem href="#two">{name}</MarkerTableOfContentsItem>
          <MarkerTableOfContentsItem href="#three">Heading three</MarkerTableOfContentsItem>
        </MarkerTableOfContents>
      </div>
      <h2 id="two">Heading two</h2>
    </>
  );
}

const marked = page.getByRole('link', { name: /^Heading two/ });

/** Where the marker is drawn off its link: past an end of it, or not beside the whole of it. Empty where it is not. */
function offLink(): string[] {
  const marker = page.getByTestId('marker-table-of-contents-marker').element();
  const link = marked.element().getBoundingClientRect();
  const { left, width } = marker.getBoundingClientRect();
  const drawnAt = (y: number) => document.elementsFromPoint(left + width / 2, y).includes(marker);
  const off: string[] = [];
  if (drawnAt(link.top - 2)) off.push('above the link');
  if (!drawnAt(link.top + 2)) off.push("not at the link's top");
  if (!drawnAt(link.bottom - 2)) off.push("not at the link's end");
  if (drawnAt(link.bottom + 2)) off.push('below the link');
  return off;
}

const twoFrames = () => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));

/** Draws the list, its marker at its link. */
async function rendered(toc: ReactNode = <Toc />): Promise<Awaited<ReturnType<typeof render>>> {
  const screen = await render(toc);
  await expect.element(marked).toHaveAttribute('aria-current', 'location');
  await expect.poll(offLink).toEqual([]);
  return screen;
}

/** A style under `.style-probe`, which draws the list otherwise than the page's own does. */
function probeStyle(rules: string): void {
  const sheet = document.head.appendChild(document.createElement('style'));
  sheet.textContent = rules;
  onTestFinished(() => {
    sheet.remove();
    document.documentElement.classList.remove('style-probe');
  });
}

beforeEach(async () => {
  document.documentElement.classList.add('style-nova');
  await document.fonts.load('16px "Geist Variable"');
});

afterEach(() => {
  document.documentElement.classList.remove('style-nova');
});

describe("MarkerTableOfContents' marker", () => {
  it('is beside its link in a list with a border', async () => {
    await rendered(<Toc list={{ border: '8px solid' }} />);
  });

  it.each([
    { what: 'border', rule: 'border: 8px solid' },
    { what: 'padding', rule: 'padding-top: 24px' },
    { what: 'gap', rule: 'gap: 24px' },
    { what: 'type', rule: 'font-size: 24px' },
    { what: 'smaller type', rule: 'font-size: 8px; line-height: 12px' },
  ])("goes with its link as a style of another $what takes the page's place, and back", async ({ rule }) => {
    probeStyle(`.style-probe .cn-marker-table-of-contents { ${rule} }`);
    await rendered();

    document.documentElement.classList.add('style-probe');
    await twoFrames();
    await expect.poll(offLink).toEqual([]);

    document.documentElement.classList.remove('style-probe');
    await twoFrames();
    await expect.poll(offLink).toEqual([]);
  });

  it.each([
    { what: 'border', of: 'marker-table-of-contents', rule: 'border: 8px solid' },
    { what: 'gap', of: 'marker-table-of-contents', rule: 'gap: 24px' },
    {
      what: 'type of its link',
      of: 'marker-table-of-contents-item[aria-current]',
      rule: 'font-size: 8px; line-height: 12px',
    },
  ])(
    'goes with its link in a list whose height the host holds, under a style of another $what',
    async ({ of, rule }) => {
      probeStyle(`.style-probe .cn-${of} { ${rule} }`);
      await rendered(<Toc list={{ height: 400, boxSizing: 'border-box' }} />);

      document.documentElement.classList.add('style-probe');
      await twoFrames();

      await expect.poll(offLink).toEqual([]);
    },
  );

  it.each(
    [
      { what: 'overflow-y: auto', clip: { overflowY: 'auto' } },
      { what: 'overflow-y: hidden', clip: { overflowY: 'hidden' } },
      { what: 'overflow: clip', clip: { overflow: 'clip' } },
      { what: 'overflow-x: clip', clip: { overflowX: 'clip' } },
      { what: 'overflow-y: clip', clip: { overflowY: 'clip' } },
      { what: 'contain: paint', clip: { contain: 'paint' } },
    ].flatMap(({ what, clip }) =>
      [8, 12].flatMap((border) => [-3, 8].map((move) => ({ what, clip: clip as CSSProperties, border, move }))),
    ),
  )(
    'goes with its link moved $move px in a list of $what inside a border of $border px',
    async ({ clip, border, move }) => {
      probeStyle(`.style-probe .cn-marker-table-of-contents-title { margin-top: ${move}px }`);
      await rendered(
        <Toc list={{ height: 400, boxSizing: 'border-box', ...clip, border: `${border}px solid`, paddingTop: 10 }} />,
      );
      // What an observer reports as it starts would otherwise be the move.
      await twoFrames();

      document.documentElement.classList.add('style-probe');
      await twoFrames();

      await expect.poll(offLink).toEqual([]);
    },
  );

  it('goes with its link as that alone gets shorter, by what the space after it grows', async () => {
    probeStyle(`
      [aria-current='location'] { flex: none; height: 40px; margin-bottom: 160px }
      .style-probe [aria-current='location'] { height: 20px; margin-bottom: 180px }
    `);
    await rendered(<Toc list={{ height: 400, boxSizing: 'border-box' }} />);

    document.documentElement.classList.add('style-probe');
    await twoFrames();

    await expect.poll(offLink).toEqual([]);
  });

  it('goes with its link as the font of the page changes', async () => {
    await rendered();

    document.documentElement.style.fontSize = '24px';
    onTestFinished(() => {
      document.documentElement.style.removeProperty('font-size');
    });
    await twoFrames();

    await expect.poll(offLink).toEqual([]);
  });

  it.each([
    { what: 'the list is narrowed and the links before it wrap', to: { column: { width: 110 } } },
    { what: 'the list is made wide again', from: { column: { width: 110 } }, to: {} },
    { what: 'what is above it grows', to: { title: <span style={{ fontSize: 40 }}>On this page</span> } },
    { what: 'its own name wraps', to: { name: 'Heading two of a longer name that takes several lines' } },
    { what: 'its own name shortens', from: { name: 'Heading two of a name that takes several lines' }, to: {} },
  ])('goes with its link as $what', async ({ from = {}, to }: { from?: TocProps; to: TocProps }) => {
    const { rerender } = await rendered(<Toc {...from} />);

    await rerender(<Toc {...to} />);
    await twoFrames();

    await expect.poll(offLink).toEqual([]);
  });

  it('is beside its link in a list that scrolls by itself, and as it scrolls', async () => {
    await rendered(<Toc list={{ height: 100, overflowY: 'auto', border: '8px solid', paddingBottom: 100 }} />);
    const list = page.getByRole('navigation').element();

    for (const scrollTop of [20, 35]) {
      list.scrollTop = scrollTop;
      await twoFrames();
      await expect.poll(offLink).toEqual([]);
    }
  });

  it('goes to the link that takes the place of the one it was at', async () => {
    const Links = (): ReactNode => {
      const [version, setVersion] = useState(0);
      return (
        <>
          {version > 0 && <p>Notes</p>}
          <MarkerTableOfContentsItem key={version} href="#two">
            Heading two
          </MarkerTableOfContentsItem>
          <button type="button" onClick={() => setVersion(1)}>
            Add notes
          </button>
        </>
      );
    };
    await rendered(
      <>
        <MarkerTableOfContents items={items} style={{ height: 300 }}>
          <MarkerTableOfContentsTitle>On this page</MarkerTableOfContentsTitle>
          <Links />
        </MarkerTableOfContents>
        <h2 id="two">Heading two</h2>
      </>,
    );
    const before = marked.element();

    await userEvent.click(page.getByRole('button', { name: 'Add notes' }));
    await expect.element(page.getByText('Notes', { exact: true })).toBeVisible();

    expect(marked.element()).not.toBe(before);
    await expect.poll(offLink).toEqual([]);
  });

  it('stays with its link in a list that is put in another place', async () => {
    const { rerender } = await rendered();

    await rerender(<Toc key="another" />);

    await expect.element(marked).toHaveAttribute('aria-current', 'location');
    await expect.poll(offLink).toEqual([]);
  });

  it('leaves nothing watching the list once it is gone', async () => {
    const watching = new Set<object>();
    for (const { prototype } of [ResizeObserver, IntersectionObserver, MutationObserver]) {
      const { observe, disconnect } = prototype;
      vi.spyOn(prototype as ResizeObserver, 'observe').mockImplementation(function (this: object, ...args) {
        watching.add(this);
        observe.apply(this as never, args as never);
      });
      vi.spyOn(prototype, 'disconnect').mockImplementation(function (this: object) {
        watching.delete(this);
        disconnect.call(this as never);
      });
    }
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    const { unmount } = await rendered();
    const list = page.getByRole('navigation').element();
    expect(watching.size).toBeGreaterThan(0);

    await unmount();

    expect(list.isConnected).toBe(false);
    expect(watching.size).toBe(0);
  });

  it('draws and watches the list anew neither once it has gone to its link nor for a page that scrolls', async () => {
    const onRender = vi.fn();
    const onError = vi.fn();
    window.addEventListener('error', onError);
    onTestFinished(() => {
      window.removeEventListener('error', onError);
      window.scrollTo(0, 0);
    });
    const toc = (column: CSSProperties): ReactNode => (
      <>
        <Profiler id="list" onRender={onRender}>
          <Toc column={column} />
        </Profiler>
        <div style={{ height: '200vh' }} />
      </>
    );
    const { rerender } = await rendered(toc({}));
    await rerender(toc({ width: 110.5 }));
    await twoFrames();
    await expect.poll(offLink).toEqual([]);
    onRender.mockClear();
    const observed = [
      vi.spyOn(IntersectionObserver.prototype, 'observe'),
      vi.spyOn(ResizeObserver.prototype, 'observe'),
    ];
    onTestFinished(() => {
      vi.restoreAllMocks();
    });

    for (let frame = 0; frame < 10; frame++) await twoFrames();
    window.scrollTo(0, 7.5);
    for (let frame = 0; frame < 10; frame++) await twoFrames();

    expect(onRender).not.toHaveBeenCalled();
    for (const observe of observed) expect(observe).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(offLink()).toEqual([]);
  });
});
