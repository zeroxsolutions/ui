import { render, screen, userEvent } from '@testing-library/react-native';
import { Button } from '../../ui/button';
import { Text } from '../../ui/text';
import { PressableCard, PressableCardTrigger } from '../data-display/pressable-card';
import { ResponsiveGrid } from './responsive-grid';

describe('ResponsiveGrid', () => {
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
