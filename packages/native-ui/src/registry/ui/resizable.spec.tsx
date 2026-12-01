import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { I18nManager, Platform, StyleSheet } from 'react-native';
import { getAnimatedStyle } from 'react-native-reanimated';
import { DirectionProvider } from './direction';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  type ResizableGroupImperativeHandle,
  type ResizablePanelGroupProps,
  type ResizablePanelImperativeHandle,
  type ResizablePanelProps,
} from './resizable';
import { Text } from './text';

type Drawn = ReturnType<typeof screen.getByTestId>;

interface PairProps extends ResizablePanelGroupProps {
  first?: ResizablePanelProps;
  second?: ResizablePanelProps;
  withHandle?: boolean;
}

/** Two panels, `left` and `right`, with a handle between them. */
function Pair({ first, second, withHandle, ...props }: PairProps) {
  return (
    <ResizablePanelGroup testID="group" {...props}>
      <ResizablePanel id="left" testID="left" defaultSize="25%" {...first}>
        <Text>Sidebar</Text>
      </ResizablePanel>
      <ResizableHandle testID="handle" withHandle={withHandle} />
      <ResizablePanel id="right" testID="right" defaultSize="75%" {...second}>
        <Text>Content</Text>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

/** How much the panel `testID` grows by, once the UI thread has drawn the layout. */
async function grow(testID: string): Promise<number> {
  await act(() => jest.advanceTimersByTimeAsync(100));
  return (getAnimatedStyle(screen.getByTestId(testID)) as { flexGrow?: number }).flexGrow ?? 0;
}

async function grows(): Promise<number[]> {
  return [await grow('left'), await grow('right')];
}

/**
 * Lays the group out `size` px along its direction with a 1px handle, as a layout pass does, so the panels
 * share `size - 1` px.
 */
async function layOut(size: number, axis: 'x' | 'y' = 'x'): Promise<void> {
  const box = (length: number) =>
    axis === 'x' ? { x: 0, y: 0, width: length, height: 200 } : { x: 0, y: 0, width: 200, height: length };
  await fireEvent(handle(), 'layout', { nativeEvent: { layout: box(1) } });
  const group = screen.getByTestId('group');
  const measurer = group.children[group.children.length - 1];
  if (typeof measurer === 'string') throw new Error('No measuring box');
  await fireEvent(measurer, 'layout', { nativeEvent: { layout: box(size) } });
}

function handle(): Drawn {
  return screen.getByTestId('handle');
}

function touch(page: number, axis: 'x' | 'y' = 'x', timestamp = 0) {
  return { nativeEvent: { pageX: axis === 'x' ? page : 0, pageY: axis === 'y' ? page : 0, timestamp } };
}

async function drag(from: number, to: number, axis: 'x' | 'y' = 'x'): Promise<void> {
  await fireEvent(handle(), 'responderGrant', touch(from, axis));
  await fireEvent(handle(), 'responderMove', touch(to, axis));
  await fireEvent(handle(), 'responderRelease', touch(to, axis));
}

async function adjust(actionName: 'increment' | 'decrement'): Promise<void> {
  await fireEvent(handle(), 'accessibilityAction', { nativeEvent: { actionName } });
}

function styleOf(element: Drawn): Record<string, unknown> {
  return (StyleSheet.flatten(element.props.style) as Record<string, unknown> | undefined) ?? {};
}

describe('Resizable', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('sizes the panels by their default sizes, in percent of the group', async () => {
    await render(<Pair />);
    await layOut(401);

    expect(await grows()).toEqual([25, 75]);
  });

  it('shares the room the sized panels leave between the panels with no size', async () => {
    await render(
      <ResizablePanelGroup testID="group">
        <ResizablePanel testID="a" defaultSize="40%" />
        <ResizableHandle />
        <ResizablePanel testID="b" />
        <ResizableHandle />
        <ResizablePanel testID="c" />
      </ResizablePanelGroup>,
    );

    expect([await grow('a'), await grow('b'), await grow('c')]).toEqual([40, 30, 30]);
  });

  it('reports the layout it starts from once the group is laid out', async () => {
    const onLayoutChange = jest.fn();
    const onLayoutChanged = jest.fn();
    await render(<Pair onLayoutChange={onLayoutChange} onLayoutChanged={onLayoutChanged} />);
    expect(onLayoutChanged).not.toHaveBeenCalled();

    await layOut(401);

    expect(onLayoutChange).toHaveBeenCalledWith({ left: 25, right: 75 });
    expect(onLayoutChanged).toHaveBeenCalledWith({ left: 25, right: 75 }, { isUserInteraction: false });
  });

  it('keeps what a person moved before the group is laid out, and reports it as it is', async () => {
    const onLayoutChange = jest.fn();
    const onLayoutChanged = jest.fn();
    await render(<Pair onLayoutChange={onLayoutChange} onLayoutChanged={onLayoutChanged} />);
    await adjust('increment');
    const moved = await grows();
    expect(moved[0]).toBeGreaterThan(25);

    await layOut(401);

    expect(await grows()).toEqual(moved);
    const layout = { left: moved[0], right: moved[1] };
    expect(onLayoutChange).toHaveBeenCalledWith(layout);
    expect(onLayoutChanged).toHaveBeenCalledWith(layout, { isUserInteraction: false });
  });

  it('keeps what a person moved before the group is laid out to a limit only its size tells', async () => {
    await render(<Pair first={{ maxSize: 120 }} />);
    await adjust('increment');
    await adjust('increment');

    await layOut(401);

    expect(await grows()).toEqual([30, 70]);
  });

  describe('a key pressed before the group is laid out', () => {
    interface Case {
      name: string;
      panels: ResizablePanelProps[];
      group?: ResizablePanelGroupProps;
      /** Each key in turn, on the handle of the same index. */
      keys: [handle: number, key: string][];
    }

    const cases: Case[] = [
      { name: 'on a px default', panels: [{ defaultSize: 100 }, {}], keys: [[0, 'ArrowRight']] },
      { name: 'on a percent default', panels: [{ defaultSize: '25%' }, {}], keys: [[0, 'ArrowRight']] },
      {
        name: 'on one handle of three panels, the last in px',
        panels: [{}, {}, { defaultSize: 80 }],
        keys: [[0, 'ArrowRight']],
      },
      {
        name: 'on both handles in turn, with px sizes and limits',
        panels: [{ defaultSize: 100, minSize: 60 }, { maxSize: 200 }, { defaultSize: 80, minSize: '10%' }],
        keys: [
          [1, 'ArrowLeft'],
          [0, 'ArrowRight'],
          [0, 'Home'],
          [1, 'ArrowRight'],
        ],
      },
      {
        name: 'on a panel that keeps its px',
        panels: [{ defaultSize: 100, groupResizeBehavior: 'preserve-pixel-size' }, {}],
        keys: [[0, 'ArrowLeft']],
      },
      {
        name: 'on a given layout',
        panels: [{ maxSize: 120 }, {}, {}],
        group: { defaultLayout: { p0: 20, p1: 50, p2: 30 } },
        keys: [
          [0, 'ArrowRight'],
          [0, 'ArrowRight'],
        ],
      },
      {
        name: 'that folds and opens a collapsible panel',
        panels: [{ defaultSize: 160, collapsible: true, minSize: 80 }, {}],
        keys: [
          [0, 'Enter'],
          [0, 'Enter'],
        ],
      },
      {
        name: 'that its limit in px stops',
        panels: [{ defaultSize: 100, maxSize: 100 }, {}],
        keys: [[0, 'ArrowRight']],
      },
    ];

    function Panels({ panels, group }: Pick<Case, 'panels' | 'group'>) {
      return (
        <ResizablePanelGroup testID="group" {...group}>
          {panels.flatMap((props, index) => [
            ...(index > 0 ? [<ResizableHandle key={`h${index}`} testID={`handle${index - 1}`} />] : []),
            <ResizablePanel key={`p${index}`} id={`p${index}`} testID={`p${index}`} {...props} />,
          ])}
        </ResizablePanelGroup>
      );
    }

    async function layOutPanels(count: number, size = 400): Promise<void> {
      for (let index = 0; index < count - 1; index += 1) {
        await fireEvent(screen.getByTestId(`handle${index}`), 'layout', {
          nativeEvent: { layout: { x: 0, y: 0, width: 1, height: 200 } },
        });
      }
      const measurer = screen.getByTestId('group').children.at(-1);
      if (measurer === undefined || typeof measurer === 'string') throw new Error('No measuring box');
      await fireEvent(measurer, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: size + count - 1, height: 200 } },
      });
    }

    async function press(keys: Case['keys']): Promise<void> {
      for (const [at, key] of keys) {
        await fireEvent(screen.getByTestId(`handle${at}`), 'keyDown', {
          nativeEvent: { key },
          preventDefault: () => {},
        });
      }
    }

    it.each(cases)('$name gives what it gives once the group is', async ({ panels, group, keys }) => {
      const drawn = async (early: boolean): Promise<number[]> => {
        const groupRef = createRef<ResizableGroupImperativeHandle>();
        const view = await render(<Panels panels={panels} group={{ ...group, groupRef }} />);
        if (early) await press(keys);
        await layOutPanels(panels.length);
        if (!early) await press(keys);
        // A panel folds and opens back to its own size: what Enter does next tells what the group remembers.
        const layouts = [Object.values(groupRef.current?.getLayout() ?? {})];
        await press([[0, 'Enter']]);
        layouts.push(Object.values(groupRef.current?.getLayout() ?? {}));
        await layOutPanels(panels.length, 800);
        layouts.push(Object.values(groupRef.current?.getLayout() ?? {}));
        await view.unmount();
        return layouts.flat();
      };
      const late = await drawn(false);
      expect(late).toHaveLength(panels.length * 3);
      expect(await drawn(true)).toEqual(late);
    });

    it('is reported once, with the layout it gives', async () => {
      const onLayoutChange = jest.fn();
      await render(<Panels panels={[{ defaultSize: 100 }, {}]} group={{ onLayoutChange }} />);
      await press([
        [0, 'ArrowRight'],
        [0, 'ArrowRight'],
      ]);

      await layOutPanels(2);

      expect(onLayoutChange.mock.calls).toEqual([[{ p0: 35, p1: 65 }]]);
    });

    it('keeps what the group ref sets after it', async () => {
      const groupRef = createRef<ResizableGroupImperativeHandle>();
      await render(<Panels panels={[{ defaultSize: 100 }, {}]} group={{ groupRef }} />);
      await press([[0, 'ArrowRight']]);
      await act(async () => {
        groupRef.current?.setLayout({ p0: 70, p1: 30 });
      });

      await layOutPanels(2);

      expect(groupRef.current?.getLayout()).toEqual({ p0: 70, p1: 30 });
    });
  });

  describe('a call through a ref before the group is laid out', () => {
    /** Two panels, the first collapsible, `p0` and `p1`, with the group's and the first panel's refs. */
    function Refs({
      groupRef,
      panelRef,
    }: {
      groupRef: ResizablePanelGroupProps['groupRef'];
      panelRef: ResizablePanelProps['panelRef'];
    }) {
      return (
        <ResizablePanelGroup testID="group" groupRef={groupRef}>
          <ResizablePanel id="p0" defaultSize={100} collapsible minSize={40} panelRef={panelRef} />
          <ResizableHandle testID="handle" />
          <ResizablePanel id="p1" />
        </ResizablePanelGroup>
      );
    }

    type Step = (refs: { group: ResizableGroupImperativeHandle; panel: ResizablePanelImperativeHandle }) => void;
    const setTo: Step = ({ group }) => {
      group.setLayout({ p0: 70, p1: 30 });
    };
    const collapse: Step = ({ panel }) => panel.collapse();
    const expand: Step = ({ panel }) => panel.expand();
    const key: Step = () => {
      fireEvent(handle(), 'keyDown', { nativeEvent: { key: 'ArrowRight' }, preventDefault: () => {} });
    };

    it.each([
      ['a layout set', [setTo]],
      ['a panel collapsed', [collapse]],
      ['a panel collapsed and opened', [collapse, expand]],
      ['a layout set, then a key', [setTo, key]],
      ['a key, then a layout set', [key, setTo]],
      ['a panel collapsed, then a key that opens it', [collapse, key]],
      ['a key, then a panel collapsed', [key, collapse]],
    ])('makes %s as it would once the group is laid out', async (_, steps) => {
      const drawn = async (early: boolean): Promise<number[]> => {
        const groupRef = createRef<ResizableGroupImperativeHandle>();
        const panelRef = createRef<ResizablePanelImperativeHandle>();
        const view = await render(<Refs groupRef={groupRef} panelRef={panelRef} />);
        const run = async (): Promise<void> => {
          for (const step of steps) {
            await act(async () => {
              if (groupRef.current && panelRef.current) step({ group: groupRef.current, panel: panelRef.current });
            });
          }
        };
        if (early) await run();
        await layOut(401);
        if (!early) await run();
        const layouts = [Object.values(groupRef.current?.getLayout() ?? {})];
        await act(async () => panelRef.current?.expand());
        layouts.push(Object.values(groupRef.current?.getLayout() ?? {}));
        await view.unmount();
        return layouts.flat();
      };
      const late = await drawn(false);
      expect(late).toHaveLength(4);
      expect(await drawn(true)).toEqual(late);
    });
  });

  describe('panels that come and go', () => {
    /** Panels `a`, `b` and, where asked, `c` after a handle of its own. */
    function Row({ third, groupRef }: { third: boolean; groupRef?: ResizablePanelGroupProps['groupRef'] }) {
      return (
        <ResizablePanelGroup testID="group" groupRef={groupRef}>
          <ResizablePanel id="a" defaultSize="40%" />
          <ResizableHandle testID="handle" />
          <ResizablePanel id="b" />
          {third ? <ResizableHandle testID="last" /> : null}
          {third ? <ResizablePanel id="c" defaultSize="20%" /> : null}
        </ResizablePanelGroup>
      );
    }

    it.each([false, true])('takes a panel and its handle added after mount, moved before: %s', async (moved) => {
      const groupRef = createRef<ResizableGroupImperativeHandle>();
      const view = await render(<Row third={false} groupRef={groupRef} />);
      await layOut(401);
      if (moved) await adjust('increment');

      await view.rerender(<Row third groupRef={groupRef} />);

      expect(groupRef.current?.getLayout()).toEqual({ a: 40, b: 40, c: 20 });
      expect(screen.getByTestId('last').props['aria-valuenow']).toBe(40);
    });

    it.each([false, true])('takes a panel and its handle added before the group is laid out: %s', async (moved) => {
      const groupRef = createRef<ResizableGroupImperativeHandle>();
      const view = await render(<Row third={false} groupRef={groupRef} />);
      if (moved) await adjust('increment');

      await view.rerender(<Row third groupRef={groupRef} />);
      await layOut(401);

      expect(groupRef.current?.getLayout()).toEqual({ a: 40, b: 40, c: 20 });
    });

    it('takes a panel and its handle added before the others', async () => {
      const groupRef = createRef<ResizableGroupImperativeHandle>();
      const tree = (first: boolean) => (
        <ResizablePanelGroup testID="group" groupRef={groupRef}>
          {first ? <ResizablePanel id="z" defaultSize="20%" /> : null}
          {first ? <ResizableHandle testID="first" /> : null}
          <ResizablePanel id="a" />
          <ResizableHandle testID="handle" />
          <ResizablePanel id="b" />
        </ResizablePanelGroup>
      );
      const view = await render(tree(false));
      await layOut(401);

      await view.rerender(tree(true));

      expect(groupRef.current?.getLayout()).toEqual({ z: 20, a: 40, b: 40 });
      expect(screen.getByTestId('first').props['aria-valuenow']).toBe(20);
      expect(handle().props['aria-valuenow']).toBe(40);
    });

    it('lets go of a panel and its handle after a move, and moves on', async () => {
      const groupRef = createRef<ResizableGroupImperativeHandle>();
      const view = await render(<Row third groupRef={groupRef} />);
      await layOut(401);
      await adjust('increment');

      await view.rerender(<Row third={false} groupRef={groupRef} />);

      expect(groupRef.current?.getLayout()).toEqual({ a: 40, b: 60 });
      await adjust('increment');
      expect(groupRef.current?.getLayout()).toEqual({ a: 45, b: 55 });
    });

    it.each([
      ['removed', true],
      ['added', false],
    ])('ends a drag when a panel is %s under it', async (_, before) => {
      const groupRef = createRef<ResizableGroupImperativeHandle>();
      const view = await render(<Row third={before} groupRef={groupRef} />);
      await layOut(401);
      await fireEvent(handle(), 'responderGrant', touch(200));
      await fireEvent(handle(), 'responderMove', touch(240));

      await view.rerender(<Row third={!before} groupRef={groupRef} />);
      const made = { a: 40, b: before ? 60 : 40, ...(before ? {} : { c: 20 }) };
      await fireEvent(handle(), 'responderMove', touch(280));
      await fireEvent(handle(), 'responderRelease', touch(280));

      expect(groupRef.current?.getLayout()).toEqual(made);
    });
  });

  it('starts from a default layout that names every panel', async () => {
    await render(<Pair defaultLayout={{ left: 60, right: 40 }} />);

    expect(await grows()).toEqual([60, 40]);
  });

  it('announces the handle as adjustable, valued at the size of the panel before it and its range', async () => {
    await render(<Pair first={{ minSize: '10%', maxSize: '50%' }} />);
    await layOut(401);

    expect(screen.getByRole('adjustable')).toHaveAccessibilityValue({ min: 10, max: 50, now: 25, text: '25%' });
    expect(handle().props.accessibilityActions).toEqual([{ name: 'increment' }, { name: 'decrement' }]);
  });

  it("grows and shrinks the panel before the handle on a screen reader's increment and decrement", async () => {
    const onLayoutChanged = jest.fn();
    await render(<Pair onLayoutChanged={onLayoutChanged} />);
    await layOut(401);
    onLayoutChanged.mockClear();

    await adjust('increment');
    expect(await grows()).toEqual([30, 70]);
    expect(onLayoutChanged).toHaveBeenLastCalledWith({ left: 30, right: 70 }, { isUserInteraction: true });

    await adjust('decrement');
    await adjust('decrement');
    expect(await grows()).toEqual([20, 80]);
    expect(handle()).toHaveAccessibilityValue({ now: 20 });
  });

  it('holds each panel between its minimum and maximum size', async () => {
    await render(<Pair first={{ minSize: '20%' }} second={{ minSize: '60%' }} />);
    await layOut(401);

    await adjust('decrement');
    await adjust('decrement');
    expect(await grows()).toEqual([20, 80]);

    for (let step = 0; step < 6; step += 1) await adjust('increment');
    expect(await grows()).toEqual([40, 60]);
  });

  it('follows a simulated drag of the handle, reporting each move and the layout once the drag ends', async () => {
    const onLayoutChange = jest.fn();
    const onLayoutChanged = jest.fn();
    await render(<Pair onLayoutChange={onLayoutChange} onLayoutChanged={onLayoutChanged} />);
    await layOut(401);
    onLayoutChange.mockClear();
    onLayoutChanged.mockClear();

    await fireEvent(handle(), 'responderGrant', touch(100));
    await fireEvent(handle(), 'responderMove', touch(120));
    await fireEvent(handle(), 'responderMove', touch(140));

    expect(await grows()).toEqual([35, 65]);
    expect(onLayoutChange).toHaveBeenLastCalledWith({ left: 35, right: 65 });
    expect(onLayoutChanged).not.toHaveBeenCalled();

    await fireEvent(handle(), 'responderRelease', touch(140));
    expect(onLayoutChanged).toHaveBeenCalledTimes(1);
    expect(onLayoutChanged).toHaveBeenCalledWith({ left: 35, right: 65 }, { isUserInteraction: true });
  });

  it("stops a simulated drag at the panels' limits", async () => {
    await render(<Pair first={{ minSize: '10%', maxSize: '50%' }} />);
    await layOut(401);

    await drag(100, 0);
    expect(await grows()).toEqual([10, 90]);

    await drag(0, 400);
    expect(await grows()).toEqual([50, 50]);
  });

  it('reads sizes given in px against the group, under a simulated drag', async () => {
    await render(<Pair first={{ defaultSize: 100, minSize: 80 }} second={{ defaultSize: undefined }} />);
    await layOut(401);

    expect(await grows()).toEqual([25, 75]);

    await drag(100, 0);
    expect(await grows()).toEqual([20, 80]);
  });

  it('snaps a collapsible panel shut once a simulated drag passes half its minimum, and open again', async () => {
    await render(<Pair first={{ collapsible: true, minSize: '20%' }} />);
    await layOut(401);

    await drag(100, 65);
    expect(await grows()).toEqual([20, 80]);

    await drag(100, 40);
    expect(await grows()).toEqual([0, 100]);

    await drag(0, 50);
    expect(await grows()).toEqual([20, 80]);
  });

  it('runs a vertical group down the screen, under a simulated drag', async () => {
    await render(<Pair orientation="vertical" />);
    await layOut(401, 'y');

    await drag(100, 140, 'y');

    expect(await grows()).toEqual([35, 65]);
    expect(styleOf(screen.getByTestId('group')).flexDirection).toBe('column');
  });

  it('draws a grip only when asked', async () => {
    await render(<Pair />);
    expect(handle().children.filter((child) => typeof child !== 'string')).toHaveLength(0);

    await render(<Pair withHandle />);
    expect(handle().children.filter((child) => typeof child !== 'string')).toHaveLength(1);
  });

  it('resets the panel before the handle to its default size on a simulated double tap', async () => {
    await render(<Pair />);
    await layOut(401);
    await drag(100, 140);
    expect(await grows()).toEqual([35, 65]);

    await fireEvent(handle(), 'responderGrant', touch(140, 'x', 1000));
    await fireEvent(handle(), 'responderRelease', touch(140, 'x', 1000));
    await fireEvent(handle(), 'responderGrant', touch(140, 'x', 1200));
    await fireEvent(handle(), 'responderRelease', touch(140, 'x', 1200));

    expect(await grows()).toEqual([25, 75]);
  });

  it('blocks a simulated drag and a screen reader adjustment when the group is disabled', async () => {
    await render(<Pair disabled />);
    await layOut(401);

    await drag(100, 140);
    await adjust('increment');

    expect(await grows()).toEqual([25, 75]);
    expect(handle()).toBeDisabled();
  });

  it('blocks a simulated drag and a screen reader adjustment by a disabled handle in an enabled group', async () => {
    await render(
      <ResizablePanelGroup testID="group">
        <ResizablePanel id="left" testID="left" defaultSize="25%" />
        <ResizableHandle testID="handle" disabled />
        <ResizablePanel id="right" testID="right" defaultSize="75%" />
      </ResizablePanelGroup>,
    );
    await layOut(401);

    await drag(100, 140);
    await adjust('increment');

    expect(await grows()).toEqual([25, 75]);
    expect(handle()).toBeDisabled();
  });

  it("reports each panel's size as it changes", async () => {
    const onResize = jest.fn();
    await render(<Pair first={{ onResize }} />);
    await layOut(401);

    expect(onResize).toHaveBeenLastCalledWith({ asPercentage: 25, inPixels: 100 }, 'left', undefined);

    await adjust('increment');
    expect(onResize).toHaveBeenLastCalledWith({ asPercentage: 30, inPixels: 120 }, 'left', {
      asPercentage: 25,
      inPixels: 100,
    });
  });

  it('keeps a panel that keeps its pixels at its px as the group changes size', async () => {
    await render(<Pair first={{ groupResizeBehavior: 'preserve-pixel-size' }} />);
    await layOut(401);

    await layOut(801);

    expect(await grows()).toEqual([12.5, 87.5]);
  });

  it('reads and sets the layout through the group ref', async () => {
    const groupRef = createRef<ResizableGroupImperativeHandle>();
    await render(<Pair groupRef={groupRef} first={{ minSize: '20%' }} />);
    await layOut(401);

    expect(groupRef.current?.getLayout()).toEqual({ left: 25, right: 75 });

    let applied;
    await act(async () => {
      applied = groupRef.current?.setLayout({ left: 10, right: 90 });
    });
    expect(applied).toEqual({ left: 20, right: 80 });
    expect(await grows()).toEqual([20, 80]);
  });

  it('collapses, opens and resizes a panel through its ref', async () => {
    const panelRef = createRef<ResizablePanelImperativeHandle>();
    await render(<Pair first={{ panelRef, collapsible: true, minSize: '10%' }} />);
    await layOut(401);

    await act(async () => panelRef.current?.collapse());
    expect(panelRef.current?.isCollapsed()).toBe(true);
    expect(await grows()).toEqual([0, 100]);

    await act(async () => panelRef.current?.expand());
    expect(await grows()).toEqual([25, 75]);

    await act(async () => panelRef.current?.resize('40%'));
    expect(panelRef.current?.getSize()).toEqual({ asPercentage: 40, inPixels: 160 });
  });

  describe('on the web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    it('is a focusable separator across the group', async () => {
      await render(<Pair />);

      expect(handle().props.role).toBe('separator');
      expect(handle().props['aria-orientation']).toBe('vertical');
      expect(handle().props.focusable).toBe(true);
    });
  });

  describe('in text read right to left', () => {
    it('grows the panel before the handle as a simulated finger moves left', async () => {
      await render(
        <DirectionProvider direction="rtl">
          <Pair />
        </DirectionProvider>,
      );
      await layOut(401);

      await drag(300, 260);

      expect(await grows()).toEqual([35, 65]);
    });

    it('runs the group from the right on a device the system lays out left to right', async () => {
      jest.spyOn(I18nManager, 'getConstants').mockReturnValue({
        ...I18nManager.getConstants(),
        isRTL: false,
      });
      await render(
        <DirectionProvider direction="rtl">
          <Pair />
        </DirectionProvider>,
      );

      expect(styleOf(screen.getByTestId('group')).flexDirection).toBe('row-reverse');
    });

    it("lays the group out in the platform's row where it already runs right to left", async () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      await render(
        <DirectionProvider direction="rtl">
          <Pair />
        </DirectionProvider>,
      );

      expect(styleOf(screen.getByTestId('group')).flexDirection).toBe('row');
    });
  });
});
