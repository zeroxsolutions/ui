import { act, render, screen, userEvent } from '@testing-library/react-native';
import { useState, type ReactNode } from 'react';
import { Dimensions } from 'react-native';
import { Button } from '../../ui/button';
import { Text } from '../../ui/text';
import { PressableCard, PressableCardTrigger } from '../data-display/pressable-card';
import { ResponsiveGrid } from './responsive-grid';

/** An element the queries return. */
type Element = ReturnType<typeof screen.getByTestId>;

/** Sets the window's width, as a rotation or a resized browser window does. */
async function windowWidth(width: number): Promise<void> {
  await act(async () => {
    Dimensions.set({
      window: { width, height: 800, scale: 2, fontScale: 1 },
      screen: { width, height: 800, scale: 2, fontScale: 1 },
    });
  });
}

const initialWidth = Dimensions.get('window').width;
afterEach(() => windowWidth(initialWidth));

/** The grid's cells: the views laid in its one wrapping row. */
function cellsOf(grid: Element): Element[] {
  return grid.children.filter((child): child is Element => typeof child !== 'string');
}

/**
 * How many cells a line of the wrapping row holds: a cell's basis is one share more than the columns, which leaves
 * the style's gaps room, so exactly that many fit before the row wraps.
 */
function columnsOf(grid: Element): number {
  // Jest draws no class, so the wrapping row is read off the classes it is given.
  expect(String(grid.props.className).split(' ')).toEqual(expect.arrayContaining(['flex-row', 'flex-wrap']));
  const bases = cellsOf(grid).map((cell) => parseFloat(String(cell.props.style?.flexBasis)));
  expect(new Set(bases).size).toBe(1);
  return Math.round(100 / bases[0]) - 1;
}

function Cards({ count }: { count: number }): ReactNode {
  return (
    <ResponsiveGrid testID="grid">
      {Array.from({ length: count }, (_, at) => (
        <Text key={at}>{`Card ${at + 1}`}</Text>
      ))}
    </ResponsiveGrid>
  );
}

/** A child that counts its own presses, so it keeps its count only while it stays mounted. */
function Counter({ name }: { name: string }): ReactNode {
  const [count, setCount] = useState(0);
  return (
    <Button onPress={() => setCount(count + 1)}>
      <Text>{`${name} ${count}`}</Text>
    </Button>
  );
}

describe('ResponsiveGrid', () => {
  it.each([
    [639, 1],
    [640, 2],
    [1023, 2],
    [1024, 3],
  ])('lays its children in as many columns as the web does at a %ipx window: %i', async (width, columns) => {
    await windowWidth(width);
    await render(<Cards count={6} />);

    expect(columnsOf(screen.getByTestId('grid'))).toBe(columns);
  });

  it('keeps the cells of a short last row as wide as the rest', async () => {
    await windowWidth(1024);
    await render(<Cards count={4} />);

    const grid = screen.getByTestId('grid');
    expect(cellsOf(grid)).toHaveLength(6);
    expect(screen.getAllByText(/^Card /)).toHaveLength(4);
  });

  it('keeps each child mounted, with its state, as the window crosses a breakpoint', async () => {
    const user = userEvent.setup();
    await windowWidth(1024);
    await render(
      <ResponsiveGrid testID="grid">
        {['Starter', 'Team', 'Business', 'Enterprise'].map((name) => (
          <Counter key={name} name={name} />
        ))}
      </ResponsiveGrid>,
    );
    await user.press(screen.getByText('Enterprise 0'));
    expect(screen.getByText('Enterprise 1')).toBeOnTheScreen();

    await windowWidth(700);
    expect(screen.getByText('Enterprise 1')).toBeOnTheScreen();

    await windowWidth(500);
    expect(screen.getByText('Enterprise 1')).toBeOnTheScreen();
  });

  it("puts the host's class on the view that lays the cells out", async () => {
    await render(<ResponsiveGrid testID="grid" className="gap-8" />);

    expect(screen.getByTestId('grid')).toHaveProp('className', expect.stringContaining('gap-8'));
  });

  it('draws the controls composed in it, each taking a press, and no other', async () => {
    const user = userEvent.setup();
    const onPick = jest.fn();
    await render(
      <ResponsiveGrid>
        {['Starter', 'Team'].map((name) => (
          <Button key={name} onPress={() => onPick(name)}>
            <Text>{name}</Text>
          </Button>
        ))}
      </ResponsiveGrid>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);

    await user.press(screen.getByRole('button', { name: 'Team' }));

    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith('Team');
  });

  it('presses the card composed in a cell, through its content, and no other', async () => {
    const onPick = jest.fn();
    await render(
      <ResponsiveGrid>
        {['Starter', 'Team'].map((name) => (
          <PressableCard key={name}>
            <Text>{name}</Text>
            <PressableCardTrigger aria-label={`Choose ${name}`} onPress={() => onPick(name)} />
          </PressableCard>
        ))}
      </ResponsiveGrid>,
    );

    await userEvent.setup().press(screen.getByText('Team'));

    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith('Team');
  });
});
