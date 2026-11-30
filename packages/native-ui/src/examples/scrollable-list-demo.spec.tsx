import { render, screen, userEvent } from '@testing-library/react-native';
import { ScrollableListDemo } from './scrollable-list-demo';

describe('ScrollableListDemo', () => {
  it('removes the row whose button is pressed, and no other', async () => {
    await render(<ScrollableListDemo />);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Remove Claude Opus' }));

    expect(screen.queryByText('Claude Opus')).toBeNull();
    expect(screen.getByText('GPT-4o')).toBeOnTheScreen();
    expect(screen.getByText('Gemini Pro')).toBeOnTheScreen();
  });

  it('draws a placeholder in the place of each row while the list loads', async () => {
    const user = userEvent.setup();
    await render(<ScrollableListDemo />);

    await user.press(screen.getByRole('button', { name: 'Show loading' }));

    expect(screen.getByTestId('loading').children).toHaveLength(3);
    expect(screen.queryByText('GPT-4o')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Show models' }));

    expect(screen.queryByTestId('loading')).toBeNull();
    expect(screen.getByText('GPT-4o')).toBeOnTheScreen();
  });
});
