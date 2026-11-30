import { isHiddenFromAccessibility, render, screen, userEvent } from '@testing-library/react-native';
import { CardFooter, CardHeader, CardTitle } from '../../ui/card';
import { Switch } from '../../ui/switch';
import {
  PressableCard,
  PressableCardAction,
  PressableCardDescription,
  PressableCardLabel,
  PressableCardTrigger,
} from './pressable-card';

type ExampleProps = {
  onPressCard?: () => void;
  onCheckedChange?: (checked: boolean) => void;
};

function Example({ onPressCard, onCheckedChange = () => undefined }: ExampleProps) {
  return (
    <PressableCard>
      <CardHeader>
        <CardTitle>Team plan</CardTitle>
        <PressableCardDescription>For a team that shares one bill.</PressableCardDescription>
      </CardHeader>
      <CardFooter>
        <PressableCardLabel tone="online">5 seats</PressableCardLabel>
        <PressableCardAction>
          <Switch aria-label="Bill Team plan yearly" checked={false} onCheckedChange={onCheckedChange} />
        </PressableCardAction>
      </CardFooter>
      <PressableCardTrigger aria-label="Choose Team plan" onPress={onPressCard} />
    </PressableCard>
  );
}

describe('PressableCard', () => {
  it('draws its header, its description and its note', async () => {
    await render(<Example />);

    expect(screen.getByRole('heading', { name: 'Team plan' })).toBeOnTheScreen();
    expect(screen.getByText('For a team that shares one bill.')).toBeOnTheScreen();
    expect(screen.getByText('5 seats')).toBeOnTheScreen();
  });

  it('is pressed through its trigger, a button named by its aria-label', async () => {
    const user = userEvent.setup();
    const onPressCard = jest.fn();
    await render(<Example onPressCard={onPressCard} />);

    await user.press(screen.getByRole('button', { name: 'Choose Team plan' }));

    expect(onPressCard).toHaveBeenCalledTimes(1);
  });

  it('is pressed by a press on its content', async () => {
    const user = userEvent.setup();
    const onPressCard = jest.fn();
    await render(<Example onPressCard={onPressCard} />);

    await user.press(screen.getByText('For a team that shares one bill.'));

    expect(onPressCard).toHaveBeenCalledTimes(1);
  });

  it('does not press the card when the control in its action is pressed', async () => {
    const user = userEvent.setup();
    const onPressCard = jest.fn();
    const onCheckedChange = jest.fn();
    await render(<Example onPressCard={onPressCard} onCheckedChange={onCheckedChange} />);

    await user.press(screen.getByRole('switch', { name: 'Bill Team plan yearly' }));

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(onPressCard).not.toHaveBeenCalled();
  });

  it('draws a card with no trigger as a plain card', async () => {
    await render(
      <PressableCard>
        <CardHeader>
          <CardTitle>Team plan</CardTitle>
        </CardHeader>
      </PressableCard>,
    );

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Team plan' })).toBeOnTheScreen();
  });
});

describe('PressableCardLabel', () => {
  it('draws its tone as a status dot before its text, hidden from a screen reader', async () => {
    await render(
      <PressableCardLabel testID="label" tone="busy">
        Needs a card on file
      </PressableCardLabel>,
    );

    const dot = screen.getByTestId('label').children[0];
    expect(typeof dot).not.toBe('string');
    if (typeof dot === 'string') return;
    expect(isHiddenFromAccessibility(dot)).toBe(true);
  });

  it('draws no dot without a tone', async () => {
    await render(<PressableCardLabel testID="label">5 seats</PressableCardLabel>);

    expect(screen.getByTestId('label').children).toHaveLength(1);
  });
});
