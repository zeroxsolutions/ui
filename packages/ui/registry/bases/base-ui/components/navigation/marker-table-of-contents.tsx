'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { cn } from '@/registry/bases/base-ui/lib/utils';

/** One heading of the page. */
interface MarkerTableOfContentsHeading {
  title: string;
  /** Its link in the page, `#` and the heading's id. */
  url: string;
  /** Its level: 2 for an `h2`. */
  depth: number;
}

interface MarkerTableOfContentsContextValue {
  /** The url of the heading marked, none until the page has hydrated. */
  marked: string | undefined;
  titleId: string;
}

const [MarkerTableOfContentsProvider, useMarkerTableOfContents] =
  createFamilyContext<MarkerTableOfContentsContextValue>('MarkerTableOfContents');

/** The id a heading's url names, as it was written where its escapes are not a URL's. */
function headingId(url: string): string {
  const id = url.slice(url.indexOf('#') + 1);
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

/** Where the area `element` scrolls in ends, from the top of the window. */
function scrollportBottom(element: Element): number {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent.getBoundingClientRect().bottom;
  }
  return window.innerHeight;
}

/**
 * The heading being read: the one the URL points at while it is in view, else the first in view, else the last the
 * reader scrolled past. A link near the page's end cannot bring its heading to the top, so the heading above it is
 * in view too, and the URL tells the two apart.
 */
function useMarkedHeading(items: readonly MarkerTableOfContentsHeading[]): string | undefined {
  const [marked, setMarked] = useState<string>();
  const urls = items.map((item) => item.url).join('\n');

  useEffect(() => {
    const find = (): { url: string; element: HTMLElement }[] =>
      urls.split('\n').flatMap((url) => {
        const element = document.getElementById(headingId(url));
        return element ? [{ url, element }] : [];
      });
    let headings: ReturnType<typeof find> = [];
    const inView = new Set<Element>();
    let reported = false;
    const mark = (): void => {
      if (!reported) return;
      const seen = headings.filter(({ element }) => inView.has(element));
      const target = headingId(window.location.hash);
      const past = headings.filter(({ element }) => element.getBoundingClientRect().top < scrollportBottom(element));
      const heading = seen.find(({ element }) => element.id === target) ?? seen[0] ?? past.at(-1);
      setMarked(heading?.url);
    };
    const observer = new IntersectionObserver((entries) => {
      reported = true;
      for (const entry of entries) {
        if (entry.isIntersecting) inView.add(entry.target);
        else inView.delete(entry.target);
      }
      mark();
    });
    // A page navigated to may have the same links over other headings, and a page's body may be drawn after its list.
    const follow = (): void => {
      const next = find();
      const same =
        next.length === headings.length && next.every(({ element }, index) => element === headings[index]?.element);
      if (same) return;
      observer.disconnect();
      inView.clear();
      headings = next;
      // What the old headings were is not where the reader is in these, and the observer has not seen these yet.
      setMarked(undefined);
      reported = false;
      for (const { element } of headings) observer.observe(element);
    };
    follow();
    const body = new MutationObserver(follow);
    body.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', mark);
    return (): void => {
      body.disconnect();
      observer.disconnect();
      window.removeEventListener('hashchange', mark);
    };
  }, [urls]);

  return marked;
}

/** The marker's box within the list, in pixels. */
interface MarkerTableOfContentsMarker {
  top: number;
  height: number;
}

/** Every hundredth of a link in view, so that a move of a pixel passes one. */
const SHARES_IN_VIEW = Array.from({ length: 101 }, (_, index) => index / 100);

/**
 * Hands `place` where the marked link is in `list`, or null where it has none, now and each time the link moves in the
 * list or either is resized, until the function it answers is called.
 */
function followMarkedLink(list: HTMLElement, place: (marker: MarkerTableOfContentsMarker | null) => void): () => void {
  let link: Element | null = null;
  let last = '';
  let moves: IntersectionObserver | undefined;
  const sizes = new ResizeObserver(() => follow());
  const follow = (): void => {
    const marked = list.querySelector('[aria-current=location]');
    if (marked !== link) {
      if (link) sizes.unobserve(link);
      if (marked) sizes.observe(marked);
      link = marked;
      last = '';
    }
    if (!link) {
      moves?.disconnect();
      moves = undefined;
      place(null);
      return;
    }
    const box = link.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    const above = box.top - bounds.top;
    const below = bounds.bottom - box.bottom;
    // The marker is placed from inside the list's border, and moves with what the list scrolls.
    const marker = { top: above - list.clientTop + list.scrollTop, height: box.height };
    // An observer reports once as it starts, when nothing has moved.
    const now = [marker.top, marker.height, above, below].join();
    if (now === last) return;
    last = now;
    place(marker);
    watch(link);
  };
  // A gap or a border can move the link and resize neither it nor the list. The list cut down to where the link is
  // shows less of the link once it is anywhere else in it, and as much of it while the page scrolls. The edges the list
  // is cut from are not the same ones in every browser for everything that clips it, so a first observer reads them.
  const watch = (target: Element): void => {
    moves?.disconnect();
    const edges = new IntersectionObserver(
      ([{ rootBounds, boundingClientRect: box }]) => {
        edges.disconnect();
        follow();
        // Where the link has moved meanwhile, another observer is reading them.
        if (moves !== edges || !rootBounds) return;
        moves = new IntersectionObserver(follow, {
          root: list,
          rootMargin: `${rootBounds.top - box.top}px 0px ${box.bottom - rootBounds.bottom}px`,
          threshold: SHARES_IN_VIEW,
        });
        moves.observe(target);
      },
      { root: list },
    );
    moves = edges;
    edges.observe(target);
  };
  follow();
  sizes.observe(list, { box: 'border-box' });
  return () => {
    moves?.disconnect();
    sizes.disconnect();
  };
}

interface MarkerTableOfContentsProps extends ComponentProps<'nav'> {
  /** The page's headings, in reading order. */
  items: readonly MarkerTableOfContentsHeading[];
}

/**
 * The page's headings as links into it, with the one being read marked: a `nav` named by its
 * `MarkerTableOfContentsTitle`, or by the `aria-label` a list with no title takes. Given no children it draws `On this
 * page` over an item per heading, and nothing for a page with no heading. Where it sits, and what scrolls it, is the
 * host's.
 */
function MarkerTableOfContents({ items, className, children, ref, ...props }: MarkerTableOfContentsProps): ReactNode {
  const marked = useMarkedHeading(items);
  const titleId = useId();
  const list = useRef<HTMLElement>(null);
  const [marker, setMarker] = useState<MarkerTableOfContentsMarker | null>(null);
  const attach = useCallback(
    (element: HTMLElement | null) => {
      list.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
      return undefined;
    },
    [ref],
  );

  // Measured before the browser paints, so the marker's first frame is already at its link rather than sliding to it.
  useLayoutEffect(() => {
    if (!list.current) return undefined;
    return followMarkedLink(list.current, (next) => {
      setMarker((drawn) => (drawn?.top === next?.top && drawn?.height === next?.height ? drawn : next));
    });
  }, [marked, items, children]);

  if (items.length === 0 && children === undefined) return null;
  return (
    <MarkerTableOfContentsProvider value={{ marked, titleId }}>
      <nav
        data-slot="marker-table-of-contents"
        aria-labelledby={props['aria-label'] === undefined ? titleId : undefined}
        className={cn('cn-marker-table-of-contents relative flex flex-col', className)}
        {...props}
        ref={attach}
      >
        {children ?? (
          <>
            <MarkerTableOfContentsTitle>On this page</MarkerTableOfContentsTitle>
            {items.map((item) => (
              <MarkerTableOfContentsItem key={item.url} href={item.url} depth={item.depth}>
                {item.title}
              </MarkerTableOfContentsItem>
            ))}
          </>
        )}
        {marker && (
          <span
            aria-hidden
            data-slot="marker-table-of-contents-marker"
            className="cn-marker-table-of-contents-marker absolute transition-[top,height] duration-200 ease-out motion-reduce:transition-none"
            style={marker}
          />
        )}
      </nav>
    </MarkerTableOfContentsProvider>
  );
}

/** The list's title, which names the landmark. */
function MarkerTableOfContentsTitle({ className, ...props }: Omit<ComponentProps<'p'>, 'id'>): ReactNode {
  const { titleId } = useMarkerTableOfContents('MarkerTableOfContentsTitle');
  return (
    <p
      data-slot="marker-table-of-contents-title"
      className={cn('cn-marker-table-of-contents-title text-muted-foreground', className)}
      {...props}
      id={titleId}
    />
  );
}

interface MarkerTableOfContentsItemProps extends ComponentProps<'a'> {
  /** The heading's link in the page, as the root's `items` spell it. */
  href: string;
  /** The heading's level, which insets a level below 2; 2 when omitted. */
  depth?: number;
}

/** A link to one heading, `aria-current="location"` and `data-active` while the reader is at it. */
function MarkerTableOfContentsItem({
  href,
  depth = 2,
  className,
  ...props
}: MarkerTableOfContentsItemProps): ReactNode {
  const { marked } = useMarkerTableOfContents('MarkerTableOfContentsItem');
  const active = marked === href;
  return (
    <a
      data-slot="marker-table-of-contents-item"
      data-active={active ? '' : undefined}
      data-depth={depth}
      href={href}
      aria-current={active ? 'location' : undefined}
      className={cn(
        'cn-marker-table-of-contents-item text-muted-foreground hover:text-foreground data-active:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

export { MarkerTableOfContents, MarkerTableOfContentsTitle, MarkerTableOfContentsItem };
export type { MarkerTableOfContentsHeading, MarkerTableOfContentsProps, MarkerTableOfContentsItemProps };
