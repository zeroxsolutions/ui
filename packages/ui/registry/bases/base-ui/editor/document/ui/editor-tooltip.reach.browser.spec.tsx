import { useState, type CSSProperties, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { cdp, page, userEvent } from 'vitest/browser';
import '../../../../../../test/nova-style.css';
import '../../styles.css';
import { centreOf, glide, mouse, pressAt, type Point } from '../../../../../../test/pointer';
import { placed, tooltip as tip } from '../../../../../../test/tooltip';
import { TooltipTrigger } from '../../../ui/tooltip';
import { EditorTooltip, EditorTooltipContent, EditorTooltipProvider } from './editor-tooltip';

type Side = 'top' | 'right' | 'bottom' | 'left';

const fixed = (left: number, top: number, width: number, height: number): CSSProperties => ({
  position: 'fixed',
  left,
  top,
  width,
  height,
});

/** Where Alpha is, with room for a tooltip on each of its sides. */
const ALPHA = fixed(400, 300, 100, 40);

/** A control with its tooltip. */
function Control({
  name,
  at,
  tip = `About ${name}`,
  side,
  disabled,
}: {
  name: string;
  at: CSSProperties;
  tip?: ReactNode;
  side?: Side;
  disabled?: boolean;
}): ReactNode {
  return (
    <EditorTooltip>
      <TooltipTrigger disabled={disabled} style={at}>
        {name}
      </TooltipTrigger>
      <EditorTooltipContent side={side}>{tip}</EditorTooltipContent>
    </EditorTooltip>
  );
}

/** A bar of controls over what else is on the page. Its tooltips open at once unless given `delay`. */
function Stage({ children, under, delay = 0 }: { children: ReactNode; under?: ReactNode; delay?: number }): ReactNode {
  return (
    <div className="style-nova">
      {under}
      <EditorTooltipProvider delay={delay}>{children}</EditorTooltipProvider>
      <input aria-label="Elsewhere" style={fixed(10, 600, 100, 30)} />
    </div>
  );
}

/** A tooltip wide and high enough to hold what lies under it. */
const BIG = <span style={{ display: 'block', width: 240, height: 60 }}>Big</span>;

const button = (name: string) => page.getByRole('button', { name, exact: true });
const boxOf = (name: string) => tip(name).element().getBoundingClientRect();
const CORNER: Point = { x: 990, y: 690 };

/** The points of a tooltip a reader of it needs: its middle and its corners, a step inside its edge. */
function placesOf(name: string): Point[] {
  const { left, right, top, bottom } = boxOf(name);
  return [
    { x: (left + right) / 2, y: (top + bottom) / 2 },
    ...[left + 8, right - 8].flatMap((x) => [top + 3, bottom - 3].map((y) => ({ x, y }))),
  ];
}

/** The names of the tooltips `points` are on, as the browser hits them, nothing over them. */
const hitAt = (points: Point[]) => [
  ...new Set(
    points.map(({ x, y }) => {
      const tooltip = document.elementFromPoint(x, y)?.closest('[data-slot=editor-tooltip-content]');
      return tooltip?.textContent?.split(' ').slice(0, 2).join(' ') ?? null;
    }),
  ),
];

/** The tooltip right above `control`, where its own opens with none in its way. */
function rightAbove(control: string): string | null | undefined {
  const { left, width, top } = button(control).element().getBoundingClientRect();
  return hitAt([{ x: left + width / 2, y: top - 16 }])[0];
}

/** Holds both tooltips to a reader: each is hit all over, stays under a real pointer, and takes a press there. */
async function expectBothReached(focused: string, hovered: string): Promise<void> {
  await placed(`About ${focused}`);
  await placed(`About ${hovered}`);
  expect(hitAt(placesOf(`About ${focused}`))).toEqual([`About ${focused}`]);
  expect(hitAt(placesOf(`About ${hovered}`))).toEqual([`About ${hovered}`]);
  for (const [from, name] of [
    [button(hovered), hovered],
    [tip(`About ${hovered}`), focused],
  ] as const) {
    const on = centreOf(tip(`About ${name}`).element());
    await glide(centreOf(from.element()), on, 4);
    await expect.element(tip(`About ${name}`)).toBeVisible();
    await mouse('press', on);
    await mouse('release', on);
    await expect.element(button(focused)).toHaveFocus();
    await expect.element(tip(`About ${name}`)).toBeVisible();
  }
}

async function hover(control: string, name = `About ${control}`): Promise<Point> {
  const at = centreOf(button(control).element());
  await mouse('hover', { x: at.x - 2, y: at.y });
  await mouse('hover', at);
  await expect.element(tip(name)).toBeVisible();
  await placed(name);
  return at;
}

/** Gives `control` the focus by key. */
async function tabTo(control: string, name = `About ${control}`): Promise<void> {
  for (let tabs = 0; tabs < 12 && document.activeElement !== button(control).element(); tabs += 1) {
    await userEvent.tab();
  }
  await expect.element(button(control)).toHaveFocus();
  await expect.element(tip(name)).toBeVisible();
  await placed(name);
}

/** Lets what waits on the clock happen, without waiting. */
function fakeClock(): void {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
}

beforeEach(async () => {
  await page.viewport(1000, 700);
  onTestFinished(() => page.viewport(414, 896));
  await mouse('hover', CORNER);
});

describe('a press on a tooltip over text', () => {
  const inText = (element: ReactNode, editable = true) => (
    <div
      className="ProseMirror"
      contentEditable={editable}
      suppressContentEditableWarning
      style={fixed(300, 340, 300, 120)}
    >
      <span id="words">Words in the text</span>
      {element}
    </div>
  );
  // Covers the middle of where Alpha's tooltip opens.
  const at: CSSProperties = { ...fixed(400, 350, 100, 50), zIndex: 1 };

  it.each([
    ['a button', <button key="it" id="it" type="button" style={at} />],
    ['a checkbox', <input key="it" id="it" type="checkbox" style={at} />],
    ['a radio button', <input key="it" id="it" type="radio" style={at} />],
    [
      'a select',
      <select key="it" id="it" style={at}>
        <option>One</option>
      </select>,
    ],
    ['a label', <label key="it" id="it" style={at} />],
    [
      'a summary',
      <details key="it">
        <summary id="it" style={at} />
      </details>,
    ],
    ['a button by its role', <span key="it" id="it" role="button" style={at} />],
    [
      'an icon in a button',
      <button key="it" type="button" style={at}>
        <svg id="it" width="100" height="50" />
      </button>,
    ],
  ])('never lands on %s in it', async (_what, element) => {
    await render(
      <Stage under={inText(element)}>
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    const pressed = vi.fn();
    document.querySelector('#it')?.addEventListener('pointerdown', pressed);
    const from = await hover('Alpha', 'Big');
    const on = centreOf(document.querySelector('#it') as Element);

    await glide(from, on, 3);
    await pressAt(on);

    expect(pressed).not.toHaveBeenCalled();
  });

  it('never lands in a frame in it', async () => {
    await render(
      <Stage under={inText(<iframe id="it" title="Frame" style={at} />)}>
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    const from = await hover('Alpha', 'Big');
    const on = centreOf(document.querySelector('#it') as Element);

    await glide(from, on, 3);
    await pressAt(on);

    expect(document.activeElement?.tagName).not.toBe('IFRAME');
  });

  it('follows no link of a read-only text', async () => {
    await render(
      <Stage
        under={inText(
          <a id="it" href="#followed" style={at}>
            .
          </a>,
          false,
        )}
      >
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    const pressed = vi.fn();
    document.querySelector('#it')?.addEventListener('pointerdown', pressed);
    const from = await hover('Alpha', 'Big');
    const on = centreOf(document.querySelector('#it') as Element);

    await glide(from, on, 3);
    await pressAt(on);

    expect(pressed).not.toHaveBeenCalled();
    expect(location.hash).not.toBe('#followed');
  });

  it.each(['email', 'number', 'password', 'search', 'tel', 'text', 'url', 'textarea'])(
    'reaches a field of type %s',
    async (type) => {
      const field = type === 'textarea' ? <textarea id="it" style={at} /> : <input id="it" type={type} style={at} />;
      await render(
        <Stage under={field}>
          <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
        </Stage>,
      );
      const from = await hover('Alpha', 'Big');
      const on = centreOf(document.querySelector('#it') as Element);

      await glide(from, on, 3);
      await pressAt(on);

      expect(document.activeElement).toBe(document.querySelector('#it'));
    },
  );

  it('reaches a read-only text', async () => {
    await render(
      <Stage under={inText(null, false)}>
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    const pressed = vi.fn();
    document.querySelector('.ProseMirror')?.addEventListener('pointerdown', pressed);
    const from = await hover('Alpha', 'Big');
    const on = centreOf(tip('Big').element());

    await glide(from, on, 3);
    await pressAt(on);

    expect(pressed).toHaveBeenCalled();
  });

  it('reaches a control under one that is closing, which took the pointer from it while open', async () => {
    const pressed = vi.fn();
    await render(
      <Stage under={<button type="button" style={at} onPointerDown={pressed} aria-label="Under" />}>
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    const from = await hover('Alpha', 'Big');
    const on = centreOf(button('Under').element());
    await glide(from, on, 3);
    const fade = tip('Big')
      .element()
      .animate({ opacity: [1, 0.9] }, { duration: 60_000 });
    onTestFinished(() => fade.cancel());

    await userEvent.keyboard('{Escape}');
    await expect.element(tip('Big')).toHaveAttribute('data-closed');
    await pressAt(on);

    expect(pressed).toHaveBeenCalled();
  });

  it('reaches the text under one that is closing', async () => {
    await render(
      <Stage under={inText(null)}>
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    await hover('Alpha', 'Big');
    const box = boxOf('Big');
    const on = { x: box.left + 60, y: box.top + 30 };
    // As a style's closing animation keeps it drawn.
    const fade = tip('Big')
      .element()
      .animate({ opacity: [1, 0.9] }, { duration: 60_000 });
    onTestFinished(() => fade.cancel());

    await userEvent.keyboard('{Escape}');
    await expect.element(tip('Big')).toHaveAttribute('data-closed');
    await pressAt(on);

    expect((document.activeElement as HTMLElement).isContentEditable).toBe(true);
  });
});

describe("a tooltip's content", () => {
  it('takes the host its press handler, its style and its other props', async () => {
    const pressed = vi.fn();
    await render(
      <Stage>
        <EditorTooltip>
          <TooltipTrigger style={ALPHA}>Alpha</TooltipTrigger>
          <EditorTooltipContent id="about-alpha" onMouseDown={pressed}>
            About Alpha
          </EditorTooltipContent>
        </EditorTooltip>
        <EditorTooltip>
          <TooltipTrigger style={fixed(700, 300, 100, 40)}>Beta</TooltipTrigger>
          <EditorTooltipContent style={{ display: 'none' }}>About Beta</EditorTooltipContent>
        </EditorTooltip>
      </Stage>,
    );
    const from = await hover('Alpha');
    const on = centreOf(tip('About Alpha').element());
    await glide(from, on, 3);
    await pressAt(on);
    expect(pressed).toHaveBeenCalledTimes(1);
    expect(tip('About Alpha').element().id).toBe('about-alpha');

    await mouse('hover', centreOf(button('Beta').element()));
    await expect.element(tip('About Beta')).toBeInTheDocument();
    expect(tip('About Beta').element().checkVisibility()).toBe(false);
  });
});

describe('the way from a control to its tooltip', () => {
  const NARROW = fixed(440, 300, 20, 40);
  const WIDE = fixed(300, 300, 300, 40);

  // `out` is how far past its edge the pointer goes, away from the tooltip's and the control's boxes alike.
  it.each<[string, CSSProperties, Side, ReactNode, (control: DOMRect, popup: DOMRect) => [Point, Point]]>([
    [
      'left of a wider tooltip',
      NARROW,
      'top',
      BIG,
      (_c, p) => [
        { x: p.left + 5, y: p.top + 20 },
        { x: p.left - 8, y: p.top + 20 },
      ],
    ],
    [
      'right of a wider tooltip',
      NARROW,
      'top',
      BIG,
      (_c, p) => [
        { x: p.right - 5, y: p.top + 20 },
        { x: p.right + 8, y: p.top + 20 },
      ],
    ],
    [
      'above a tooltip',
      NARROW,
      'top',
      BIG,
      (_c, p) => [
        { x: p.left + 120, y: p.top + 5 },
        { x: p.left + 120, y: p.top - 8 },
      ],
    ],
    [
      'below a tooltip',
      NARROW,
      'bottom',
      BIG,
      (_c, p) => [
        { x: p.left + 120, y: p.bottom - 5 },
        { x: p.left + 120, y: p.bottom + 8 },
      ],
    ],
    [
      'left of a narrower tooltip',
      WIDE,
      'top',
      BIG,
      (_c, p) => [
        { x: p.left + 5, y: p.top + 5 },
        { x: p.left - 12, y: p.top + 5 },
      ],
    ],
    [
      'below its control',
      NARROW,
      'top',
      BIG,
      (c) => [
        { x: c.left + 10, y: c.bottom - 5 },
        { x: c.left + 10, y: c.bottom + 8 },
      ],
    ],
    [
      'above its control',
      NARROW,
      'bottom',
      BIG,
      (c) => [
        { x: c.left + 10, y: c.top + 5 },
        { x: c.left + 10, y: c.top - 8 },
      ],
    ],
  ])('ends %s', async (_where, at, side, big, way) => {
    await render(
      <Stage>
        <Control name="Alpha" at={at} side={side} tip={big} />
      </Stage>,
    );
    const from = await hover('Alpha', 'Big');
    const [on, out] = way(button('Alpha').element().getBoundingClientRect(), boxOf('Big'));
    await glide(from, on, 3);
    await expect.element(tip('Big')).toBeVisible();

    await mouse('hover', out);

    await expect.element(tip('Big')).not.toBeInTheDocument();
  });

  it.each(['above', 'below'])('ends %s a tooltip as high as its control, beside it', async (where) => {
    const { rerender } = await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} side="right" tip={BIG} />
      </Stage>,
    );
    await hover('Alpha', 'Big');
    const { height } = boxOf('Big');
    await rerender(
      <Stage>
        <Control name="Alpha" at={{ ...ALPHA, height }} side="right" tip={BIG} />
      </Stage>,
    );
    await placed('Big');
    const box = boxOf('Big');
    const on = { x: box.left + 20, y: box.top + box.height / 2 };
    await glide(centreOf(button('Alpha').element()), on, 3);
    await expect.element(tip('Big')).toBeVisible();

    await mouse('hover', { x: on.x, y: where === 'above' ? box.top - 8 : box.bottom + 8 });

    await expect.element(tip('Big')).not.toBeInTheDocument();
  });
});

const EVENTS = ['pointerover', 'pointerenter', 'pointermove', 'mouseover', 'mouseenter', 'mousemove'] as const;

describe('what a tooltip keeps from what is under it', () => {
  /** Beta, under the tooltip of Alpha where `at` says. */
  const pair = (at: CSSProperties, side: Side, tipOfAlpha: ReactNode = BIG) => (
    <Stage>
      <Control name="Alpha" at={ALPHA} side={side} tip={tipOfAlpha} />
      <Control name="Beta" at={at} side="top" />
    </Stage>
  );
  const heard = (name: string, type: string) => {
    const spy = vi.fn();
    button(name).element().addEventListener(type, spy);
    return spy;
  };

  it('is every event of the pointer, off text onto a control', async () => {
    await render(
      <Stage
        under={
          <p contentEditable suppressContentEditableWarning style={fixed(300, 340, 300, 120)}>
            Words
          </p>
        }
      >
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
        <Control name="Beta" at={fixed(480, 346, 100, 50)} />
      </Stage>,
    );
    const spies = EVENTS.map((type) => [type, heard('Beta', type)] as const);
    const from = await hover('Alpha', 'Big');
    const box = boxOf('Big');
    const y = box.top + box.height / 2;
    await glide(from, { x: 420, y }, 3);

    await mouse('hover', { x: 500, y });

    expect(spies.filter(([, spy]) => spy.mock.calls.length > 0).map(([type]) => type)).toEqual([]);
    await expect.element(tip('Big')).toBeVisible();
  });

  it.each(['top', 'right'] as const)('is the pointer in the gap on its %s', async (side) => {
    const gap = { top: fixed(400, 292, 100, 16), right: fixed(492, 300, 16, 40) };
    await render(pair(gap[side], side));
    const from = { x: 450, y: 320 };
    await mouse('hover', { x: 449, y: 320 });
    await mouse('hover', from);
    await expect.element(tip('Big')).toBeVisible();
    await placed('Big');
    const point = { top: { x: 450, y: 298 }, right: { x: 502, y: 320 } }[side];
    expect(document.elementFromPoint(point.x, point.y)).toBe(button('Beta').element());

    await mouse('hover', point);

    await expect.element(tip('Big')).toBeVisible();
    expect(tip('About Beta').query()).toBeNull();
  });

  it('is nothing beside the gap', async () => {
    await render(pair(fixed(600, 280, 60, 40), 'top'));
    await hover('Alpha', 'Big');

    await mouse('hover', { x: 640, y: 298 });

    await expect.element(tip('About Beta')).toBeVisible();
  });

  it('is nothing in the gap of one the pointer does not hold', async () => {
    await render(pair(fixed(400, 292, 100, 16), 'top'));
    await tabTo('Alpha', 'Big');

    await mouse('hover', { x: 450, y: 298 });

    await expect.element(tip('About Beta')).toBeVisible();
  });

  it('is nothing the text in the gap hears', async () => {
    await render(
      <Stage
        under={
          <p contentEditable suppressContentEditableWarning style={fixed(300, 250, 300, 60)}>
            Words
          </p>
        }
      >
        <Control name="Alpha" at={ALPHA} side="top" tip={BIG} />
      </Stage>,
    );
    const spy = vi.fn();
    document.querySelector('p')?.addEventListener('mousemove', spy);
    const at = await hover('Alpha', 'Big');

    await mouse('hover', { x: at.x, y: 298 });

    expect(spy).toHaveBeenCalled();
  });

  it('is nothing of a drag on the page that crosses it', async () => {
    await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} side="top" tip={BIG} />
      </Stage>,
    );
    await tabTo('Alpha', 'Big');
    const moves = vi.fn();
    document.addEventListener('mousemove', moves);
    onTestFinished(() => document.removeEventListener('mousemove', moves));

    await mouse('hover', centreOf(tip('Big').element()));

    expect(moves).toHaveBeenCalled();
  });

  it.each([
    ['left', (p: DOMRect) => [fixed(p.left - 40, p.top, 38, 40), { x: p.left - 4, y: p.top + 20 }]],
    ['right', (p: DOMRect) => [fixed(p.right + 2, p.top, 38, 40), { x: p.right + 4, y: p.top + 20 }]],
    ['above', (p: DOMRect) => [fixed(p.left + 100, p.top - 42, 40, 40), { x: p.left + 120, y: p.top - 4 }]],
  ] as [string, (p: DOMRect) => [CSSProperties, Point]][])(
    'is nothing past its edge, %s of it',
    async (_side, where) => {
      const { rerender } = await render(pair(fixed(0, 0, 1, 1), 'top'));
      await tabTo('Alpha', 'Big');
      const [at, point] = where(boxOf('Big'));
      await rerender(pair(at, 'top'));
      const spy = heard('Beta', 'mousemove');

      await mouse('hover', point);
      await mouse('hover', { x: point.x, y: point.y + 1 });

      expect(spy).toHaveBeenCalled();
    },
  );

  it('is nothing past its lower edge', async () => {
    const { rerender } = await render(pair(fixed(0, 0, 1, 1), 'bottom'));
    await tabTo('Alpha', 'Big');
    const { left, bottom } = boxOf('Big');
    await rerender(pair(fixed(left + 100, bottom + 2, 40, 40), 'bottom'));
    const spy = heard('Beta', 'mousemove');

    await mouse('hover', { x: left + 120, y: bottom + 6 });
    await mouse('hover', { x: left + 121, y: bottom + 6 });

    expect(spy).toHaveBeenCalled();
  });
});

describe('a control a tooltip closed by Escape uncovers', () => {
  // A mouse event reads whole pixels where a pointer event reads parts of one, and the tooltip's centre is at neither.
  it.each([0.25, 0.75])('opens none of its own under a pointer that has not moved, %s of a pixel in', async (part) => {
    await render(
      <Stage>
        <Control name="Beta" at={fixed(400, 346, 100, 50)} />
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    const from = await hover('Alpha', 'Big');
    const on = { x: 450 + part, y: 370 + part };
    await glide(from, on, 3);
    await userEvent.keyboard('{Escape}');
    await expect.element(tip('Big')).not.toBeInTheDocument();
    fakeClock();

    await mouse('hover', on);
    vi.advanceTimersByTime(5000);
    expect(tip('About Beta').query()).toBeNull();
    vi.useRealTimers();

    await mouse('hover', CORNER);
    await mouse('hover', on);
    await expect.element(tip('About Beta')).toBeVisible();
  });

  it.each([
    ['across', 5, 0],
    ['down', 0, 5],
  ])('opens its own once the pointer moves %s', async (_how, x, y) => {
    await render(
      <Stage>
        <Control name="Beta" at={fixed(400, 346, 100, 50)} />
        <Control name="Alpha" at={ALPHA} side="bottom" tip={BIG} />
      </Stage>,
    );
    const from = await hover('Alpha', 'Big');
    const on = { x: 450, y: 370 };
    await glide(from, on, 3);
    await userEvent.keyboard('{Escape}');
    await expect.element(tip('Big')).not.toBeInTheDocument();

    await mouse('hover', { x: on.x + x, y: on.y + y });
    await mouse('hover', { x: on.x + 2 * x, y: on.y + 2 * y });

    await expect.element(tip('About Beta')).toBeVisible();
  });

  it('opens its own for the focus, which the pointer resting on it does not keep from it', async () => {
    await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} />
      </Stage>,
    );
    await hover('Alpha');
    await userEvent.keyboard('{Escape}');
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();

    await tabTo('Alpha');
  });
});

describe('a key with a tooltip open', () => {
  it('is left to an input method that is composing, whose Escape closes no tooltip', async () => {
    await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} />
      </Stage>,
    );
    const field = page.getByRole('textbox', { name: 'Elsewhere' });
    await userEvent.click(field);
    await hover('Alpha');
    const composing: boolean[] = [];
    (field.element() as HTMLInputElement).addEventListener('keydown', (event) => composing.push(event.isComposing));
    await cdp().send('Input.imeSetComposition', { text: 'ni', selectionStart: 2, selectionEnd: 2 });

    await userEvent.keyboard('{Escape}');

    expect(composing).toEqual([true]);
    expect(tip('About Alpha').query()).not.toBeNull();
    await cdp().send('Input.insertText', { text: 'ni' });
    await userEvent.keyboard('{Escape}');
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it('is the page its own unless it is Escape', async () => {
    await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} />
      </Stage>,
    );
    const field = page.getByRole('textbox', { name: 'Elsewhere' });
    await userEvent.click(field);
    await hover('Alpha');

    await userEvent.keyboard('a');

    await expect.element(field).toHaveValue('a');
    await expect.element(tip('About Alpha')).toBeVisible();
  });

  it("closes it alone in the browser's own dialog", async () => {
    await render(
      <Stage under={<dialog id="own">Own dialog</dialog>}>
        <Control name="Alpha" at={ALPHA} />
      </Stage>,
    );
    await hover('Alpha');
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    dialog.showModal();

    await userEvent.keyboard('{Escape}');

    expect(dialog.open).toBe(true);
  });
});

describe("a tooltip the keyboard's focus opened", () => {
  const wide = (name: string) => `About ${name} ${'wide '.repeat(8)}`;
  const two = (
    <Stage
      under={
        <p contentEditable suppressContentEditableWarning style={fixed(200, 180, 600, 110)}>
          Words
        </p>
      }
    >
      <Control name="Alpha" at={ALPHA} side="top" tip={wide('Alpha')} />
      <Control name="Beta" at={fixed(502, 300, 100, 40)} side="top" tip={wide('Beta')} />
      <Control name="Gamma" at={fixed(604, 300, 100, 40)} side="top" tip={wide('Gamma')} />
    </Stage>
  );

  /** Two neighbors, with no text under their tooltips, each opened `side` of its control, Beta's at `top`. */
  const bare = (side: Side = 'top', top = 300, delay = 0) => (
    <Stage delay={delay}>
      <Control name="Alpha" at={ALPHA} side={side} tip={wide('Alpha')} />
      <Control name="Beta" at={fixed(502, top, 100, 40)} side={side} tip={wide('Beta')} />
    </Stage>
  );

  it.each(['its control', 'the tooltip'])('stays as the pointer comes onto %s and leaves', async (what) => {
    await render(two);
    await tabTo('Alpha');
    const control = centreOf(button('Alpha').element());
    const popup = centreOf(tip('About Alpha').element());
    if (what === 'its control') await glide({ x: control.x, y: 400 }, control, 3);
    else await glide({ x: popup.x, y: 100 }, popup, 3);
    fakeClock();

    await mouse('hover', CORNER);
    vi.advanceTimersByTime(600_000);
    await mouse('hover', { x: CORNER.x - 1, y: CORNER.y });

    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it('stays as the pointer leaves the page', async () => {
    await render(two);
    await tabTo('Alpha');
    await mouse('hover', centreOf(tip('About Alpha').element()));

    await mouse('hover', { x: 500, y: 720 });
    await mouse('hover', CORNER);

    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it.each(['its control', 'the page'])('stays through a press on %s that moves no focus', async (where) => {
    await render(two);
    await tabTo('Alpha');
    const at = where === 'the page' ? { x: 800, y: 500 } : centreOf(button('Alpha').element());
    const keep = (event: Event) => event.preventDefault();
    document.addEventListener('mousedown', keep);
    onTestFinished(() => document.removeEventListener('mousedown', keep));

    await mouse('hover', at);
    await pressAt(at);
    await mouse('hover', { x: at.x + 1, y: at.y });

    await expect.element(button('Alpha')).toHaveFocus();
    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it('closes as the focus leaves', async () => {
    await render(two);
    await tabTo('Alpha');

    await userEvent.tab();

    await expect.element(tip('About Beta')).toBeVisible();
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it('stays as the focus leaves with the pointer on it, and closes once that leaves too', async () => {
    await render(two);
    await tabTo('Alpha');
    await mouse('hover', centreOf(button('Alpha').element()));

    await userEvent.tab();
    await expect.element(tip('About Beta')).toBeVisible();
    await mouse('hover', { x: 451, y: 320 });
    expect(tip('About Alpha').query()).not.toBeNull();

    await mouse('hover', CORNER);
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it.each(['its control', 'the tooltip'])(
    'stays with the pointer on %s as the focus leaves for no other tooltip',
    async (what) => {
      await render(two);
      await tabTo('Gamma');
      const at = centreOf((what === 'its control' ? button('Gamma') : tip('About Gamma')).element());
      await mouse('hover', at);

      // The focus that left is read on the clock.
      fakeClock();
      await userEvent.tab();
      expect(document.activeElement).toBe(page.getByRole('textbox', { name: 'Elsewhere' }).element());
      vi.advanceTimersByTime(10);
      await mouse('hover', { x: at.x + 1, y: at.y });

      expect(tip('About Gamma').query()).not.toBeNull();
    },
  );

  it('keeps the pointer on it as the focus comes to it and goes on to another', async () => {
    await render(two);
    const from = await hover('Alpha');
    const on = centreOf(tip('About Alpha').element());
    await glide(from, on, 3);
    await tabTo('Alpha');

    await tabTo('Beta');
    await mouse('hover', { x: on.x + 1, y: on.y });

    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it('closes as the focus goes on, the pointer gone since it was on one that Escape closed', async () => {
    await render(two);
    const from = await hover('Alpha');
    await glide(from, centreOf(tip('About Alpha').element()), 3);
    await userEvent.keyboard('{Escape}');
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
    await mouse('hover', CORNER);
    await tabTo('Alpha');

    await tabTo('Beta');

    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it.each([
    ['of its bar', bare()],
    [
      'of another bar',
      <Stage key="bars">
        <Control name="Alpha" at={ALPHA} side="top" tip={wide('Alpha')} />
        <EditorTooltipProvider>
          <Control name="Beta" at={fixed(502, 300, 100, 40)} side="top" tip={wide('Beta')} />
        </EditorTooltipProvider>
      </Stage>,
    ],
  ])('opens beside its control though the one %s the focus left has not closed yet', async (_whose, bars) => {
    await render(bars);
    await tabTo('Alpha');
    // What closes the first waits on the clock.
    fakeClock();

    await userEvent.tab();
    await placed('About Beta');

    expect(rightAbove('Beta')).toBe('About Beta');
    vi.advanceTimersByTime(10);
  });

  it('is drawn apart from another by the room both take once drawn, smaller as they open', async () => {
    const opening = document.createElement('style');
    opening.textContent = '[data-slot=editor-tooltip-content] { scale: 0.2 }';
    document.head.append(opening);
    onTestFinished(() => opening.remove());
    await render(bare());
    await tabTo('Alpha');
    await hover('Beta');

    opening.remove();

    await expectBothReached('Alpha', 'Beta');
  });

  it.each(['removed', 'disabled'])('closes as its control is %s', async (how) => {
    let end: () => void = () => {};
    function Going(): ReactNode {
      const [gone, setGone] = useState(false);
      end = () => setGone(true);
      return (
        <Stage>
          {gone && how === 'removed' ? null : (
            <EditorTooltip>
              <TooltipTrigger render={<button type="button" style={ALPHA} disabled={gone} />}>Alpha</TooltipTrigger>
              <EditorTooltipContent>About Alpha</EditorTooltipContent>
            </EditorTooltip>
          )}
        </Stage>
      );
    }
    await render(<Going />);
    await tabTo('Alpha');

    end();

    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it.each(['the focus came first', 'the pointer came first'])(
    "is drawn apart from another control's the pointer opened, where %s, both staying",
    async (how) => {
      // With no delay a move would come after the tooltip opened, and the pointer's rest on its control go unread.
      await render(bare('top', 300, 400));
      if (how === 'the focus came first') {
        await tabTo('Alpha');
        await hover('Beta');
      } else {
        await hover('Beta');
        await tabTo('Alpha');
      }

      await expectBothReached('Alpha', 'Beta');
      await mouse('hover', CORNER);
      await expect.element(tip('About Beta')).not.toBeInTheDocument();
      expect(tip('About Alpha').query()).not.toBeNull();
    },
  );

  it.each<[Side, number]>([
    ['top', 310],
    ['bottom', 290],
  ])('is drawn clear of another on its %s, the control at %s beside one at 300', async (side, top) => {
    await render(bare(side, top));
    await tabTo('Alpha');
    await hover('Beta');

    const alpha = boxOf('About Alpha');
    const between = { x: alpha.right - 4, y: side === 'top' ? alpha.top - 2 : alpha.bottom + 2 };
    expect(hitAt([between])).toEqual([null]);
    await expectBothReached('Alpha', 'Beta');
  });

  it('opens beside its control again once no other is in its way', async () => {
    await render(bare());
    await tabTo('Alpha');
    await hover('Beta');
    expect(rightAbove('Beta')).not.toBe('About Beta');
    await mouse('hover', CORNER);
    await expect.element(tip('About Beta')).not.toBeInTheDocument();
    await userEvent.click(page.getByRole('textbox', { name: 'Elsewhere' }));
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();

    await hover('Beta');

    expect(rightAbove('Beta')).toBe('About Beta');
  });

  it('opens beside its control where the one before closes as the focus moves on', async () => {
    await render(bare());
    await tabTo('Alpha');

    await tabTo('Beta');

    expect(rightAbove('Beta')).toBe('About Beta');
  });

  it('is drawn where it is, another one open with room beside it', async () => {
    await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} side="top" />
        <Control name="Beta" at={fixed(800, 300, 100, 40)} side="top" />
        <Control name="Delta" at={fixed(400, 100, 100, 40)} side="top" />
        <Control name="Low" at={fixed(400, 500, 100, 40)} side="top" />
        <Control name="Left" at={fixed(50, 300, 100, 40)} side="top" />
      </Stage>,
    );
    await tabTo('Alpha');
    for (const other of ['Beta', 'Delta', 'Low', 'Left']) {
      await hover(other);
      expect(rightAbove(other)).toBe(`About ${other}`);
    }
  });

  it("leaves the pointer its instant move along the bar, the bar's other tooltips giving way", async () => {
    await render(
      <Stage delay={400}>
        <Control name="Alpha" at={ALPHA} />
        <Control name="Beta" at={fixed(502, 300, 100, 40)} />
        <Control name="Gamma" at={fixed(604, 300, 100, 40)} />
      </Stage>,
    );
    await tabTo('Alpha');
    await hover('Beta');
    fakeClock();

    await mouse('hover', centreOf(button('Gamma').element()));

    expect(tip('About Gamma').query()).not.toBeNull();
    vi.useRealTimers();
    await expect.element(tip('About Beta')).not.toBeInTheDocument();
    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it('lets a press through to the text under it, another one open, which closes it as the focus leaves', async () => {
    await render(two);
    await tabTo('Alpha');
    const from = await hover('Beta');
    const on = centreOf(tip('About Alpha').element());

    await glide(from, on, 3);
    await pressAt(on);

    expect((document.activeElement as HTMLElement).isContentEditable).toBe(true);
    await mouse('hover', { x: 800, y: 600 });
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it('keeps one the pointer is on as the focus opens another', async () => {
    await render(two);
    const from = await hover('Gamma');
    const on = centreOf(tip('About Gamma').element());
    await glide(from, on, 3);

    await tabTo('Alpha');
    await mouse('hover', { x: on.x + 1, y: on.y });

    expect(tip('About Gamma').query()).not.toBeNull();
    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it('closes with the other on one Escape, neither back until its own control is left and come to again', async () => {
    await render(two);
    await tabTo('Alpha');
    const at = await hover('Beta');

    await userEvent.keyboard('{Escape}');
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
    await expect.element(tip('About Beta')).not.toBeInTheDocument();
    await expect.element(button('Alpha')).toHaveFocus();
    fakeClock();
    await glide(at, { x: at.x + 8, y: at.y }, 4);
    vi.advanceTimersByTime(5000);
    expect(tip('About').query()).toBeNull();
    vi.useRealTimers();

    await mouse('hover', CORNER);
    await hover('Beta');
    expect(tip('About Alpha').query()).toBeNull();
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    await expect.element(tip('About Alpha')).toBeVisible();
  });
});

describe('a tooltip the pointer opened', () => {
  it('opens after its provider its own delay, where a host names one', async () => {
    await render(
      <EditorTooltipProvider delay={2000}>
        <Control name="Alpha" at={ALPHA} />
      </EditorTooltipProvider>,
    );
    fakeClock();
    await mouse('hover', { x: 449, y: 320 });
    vi.advanceTimersByTime(1500);
    expect(tip('About Alpha').query()).toBeNull();
    vi.advanceTimersByTime(600);
    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it.each(['its control', 'the page'])('closes on a press on %s', async (where) => {
    await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} />
      </Stage>,
    );
    const at = await hover('Alpha');
    if (where === 'its control') await pressAt(at);
    else await pressAt({ x: 800, y: 500 });

    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it('closes as its control is removed under the pointer on it', async () => {
    const { rerender } = await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} />
      </Stage>,
    );
    const from = await hover('Alpha');
    await glide(from, centreOf(tip('About Alpha').element()), 3);

    await rerender(
      <Stage>
        <EditorTooltip>
          <EditorTooltipContent>About Alpha</EditorTooltipContent>
        </EditorTooltip>
      </Stage>,
    );

    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it('stays through the focus on its control leaving, and forgets that focus', async () => {
    await render(
      <Stage>
        <Control name="Alpha" at={ALPHA} />
      </Stage>,
    );
    await hover('Alpha');
    await tabTo('Alpha');
    await userEvent.tab();
    await mouse('hover', { x: 451, y: 320 });
    expect(tip('About Alpha').query()).not.toBeNull();

    await mouse('hover', CORNER);

    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });
});
