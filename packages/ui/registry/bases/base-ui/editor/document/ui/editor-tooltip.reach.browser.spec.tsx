import { useState, type CSSProperties, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import '../../../../../../test/nova-style.css';
import '../../styles.css';
import { centreOf, glide, mouse, pressAt, type Point } from '../../../../../../test/pointer';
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

/** A bar of controls, with what else is on the page drawn under them. */
function Stage({ children, under }: { children: ReactNode; under?: ReactNode }): ReactNode {
  return (
    <div className="style-nova">
      {under}
      <EditorTooltipProvider>{children}</EditorTooltipProvider>
      <input aria-label="Elsewhere" style={fixed(10, 600, 100, 30)} />
    </div>
  );
}

/** A tooltip wide and high enough to hold what lies under it. */
const BIG = <span style={{ display: 'block', width: 240, height: 60 }}>Big</span>;

const tip = (name: string) => page.getByTestId('editor-tooltip-content').filter({ hasText: name });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const boxOf = (name: string) => tip(name).element().getBoundingClientRect();
const CORNER: Point = { x: 990, y: 690 };

/** Resolves once two frames find the tooltip in one place. */
async function placed(name: string): Promise<void> {
  let before = '';
  await expect
    .poll(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const now = JSON.stringify(boxOf(name));
      const still = now === before;
      before = now;
      return still;
    })
    .toBe(true);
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

  it.each(['its control', 'the tooltip', 'both'])('stays as the pointer comes onto %s and leaves', async (what) => {
    await render(two);
    await tabTo('Alpha');
    const control = centreOf(button('Alpha').element());
    const popup = centreOf(tip('About Alpha').element());
    if (what !== 'the tooltip') await glide({ x: control.x, y: 400 }, control);
    if (what !== 'its control') await glide(what === 'both' ? control : { x: popup.x, y: 100 }, popup);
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

      await userEvent.tab();
      await expect.element(page.getByRole('textbox', { name: 'Elsewhere' })).toHaveFocus();
      // The focus that left is read on a timer, which a further one runs after.
      await new Promise((resolve) => setTimeout(resolve));
      await mouse('hover', { x: at.x + 1, y: at.y });

      expect(tip('About Gamma').query()).not.toBeNull();
    },
  );

  it('keeps the pointer on it as the focus comes to it and goes on to another', async () => {
    await render(two);
    const from = await hover('Alpha');
    const on = centreOf(tip('About Alpha').element());
    await glide(from, on);
    await tabTo('Alpha');

    await tabTo('Beta');
    await mouse('hover', { x: on.x + 1, y: on.y });

    expect(tip('About Alpha').query()).not.toBeNull();
  });

  it('closes as the focus goes on, the pointer gone since it was on one that Escape closed', async () => {
    await render(two);
    const from = await hover('Alpha');
    await glide(from, centreOf(tip('About Alpha').element()));
    await userEvent.keyboard('{Escape}');
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
    await mouse('hover', CORNER);
    await tabTo('Alpha');

    await tabTo('Beta');

    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it.each([
    ['of its bar', two],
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
    const { top } = boxOf('About Alpha');
    // What closes the first waits on the clock.
    fakeClock();

    await userEvent.tab();
    for (let frame = 0; frame < 3; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(boxOf('About Beta').top).toBe(top);
    vi.advanceTimersByTime(10);
  });

  it('is drawn apart from another by the room both take once drawn, smaller as they open', async () => {
    const opening = document.createElement('style');
    opening.textContent = '[data-slot=editor-tooltip-content] { scale: 0.2 }';
    document.head.append(opening);
    onTestFinished(() => opening.remove());
    await render(two);
    await tabTo('Alpha');
    await hover('Beta');

    opening.remove();

    expect(boxOf('About Beta').bottom).toBeLessThanOrEqual(boxOf('About Alpha').top);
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
      await render(two);
      if (how === 'the focus came first') {
        await tabTo('Alpha');
        await hover('Beta');
      } else {
        await hover('Beta');
        await tabTo('Alpha');
      }
      await expect
        .poll(() => {
          const [a, b] = [boxOf('About Alpha'), boxOf('About Beta')];
          return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        })
        .toBe(true);
      await placed('About Beta');
      await placed('About Alpha');
      const beta = centreOf(tip('About Beta').element());

      await glide(centreOf(button('Beta').element()), beta);

      expect(tip('About Beta').query()).not.toBeNull();
      expect(tip('About Alpha').query()).not.toBeNull();
      await mouse('hover', CORNER);
      await expect.element(tip('About Beta')).not.toBeInTheDocument();
      expect(tip('About Alpha').query()).not.toBeNull();
    },
  );

  it('opens beside its control again once no other is in its way', async () => {
    await render(two);
    await hover('Beta');
    const alone = boxOf('About Beta').top;
    await mouse('hover', CORNER);
    await expect.element(tip('About Beta')).not.toBeInTheDocument();
    await tabTo('Alpha');
    await hover('Beta');
    await expect.poll(() => boxOf('About Beta').top).not.toBe(alone);
    await mouse('hover', CORNER);
    await expect.element(tip('About Beta')).not.toBeInTheDocument();
    await userEvent.click(page.getByRole('textbox', { name: 'Elsewhere' }));
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();

    await hover('Beta');

    expect(boxOf('About Beta').top).toBe(alone);
  });

  it('opens beside its control where the one before closes as the focus moves on', async () => {
    await render(two);
    await tabTo('Alpha');
    const { top } = boxOf('About Alpha');

    await tabTo('Beta');

    expect(boxOf('About Beta').top).toBe(top);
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
      const [control, popup] = [button(other).element().getBoundingClientRect(), boxOf(`About ${other}`)];
      const away = Math.min(Math.abs(control.top - popup.bottom), Math.abs(popup.top - control.bottom));
      expect(away, other).toBeLessThan(8);
    }
  });

  it("leaves the pointer its instant move along the bar, the bar's other tooltips giving way", async () => {
    await render(two);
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

    await glide(from, on);
    await pressAt(on);

    expect((document.activeElement as HTMLElement).isContentEditable).toBe(true);
    await mouse('hover', { x: 800, y: 600 });
    await expect.element(tip('About Alpha')).not.toBeInTheDocument();
  });

  it('keeps one the pointer is on as the focus opens another', async () => {
    await render(two);
    const from = await hover('Gamma');
    const on = centreOf(tip('About Gamma').element());
    await glide(from, on);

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
