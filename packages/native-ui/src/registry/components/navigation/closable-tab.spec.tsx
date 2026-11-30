import { render, screen, userEvent } from '@testing-library/react-native';
import { ItemActions, ItemContent } from '../../ui/item';
import { ClosableTab, ClosableTabCloseButton, ClosableTabTitle, type ClosableTabProps } from './closable-tab';

beforeEach(() => {
  jest.clearAllMocks();
});

function Example({ onClose, ...props }: ClosableTabProps & { onClose?: () => void }) {
  return (
    <ClosableTab {...props}>
      <ItemContent>
        <ClosableTabTitle>page.tsx</ClosableTabTitle>
      </ItemContent>
      <ItemActions>
        <ClosableTabCloseButton aria-label="Close page.tsx" onPress={onClose} />
      </ItemActions>
    </ClosableTab>
  );
}

describe('ClosableTab', () => {
  it('shows the close button at all times', async () => {
    await render(<Example />);
    expect(screen.getByRole('button', { name: 'Close page.tsx' })).toBeOnTheScreen();

    await screen.rerender(<Example dirty />);
    expect(screen.getByRole('button', { name: 'Close page.tsx' })).toBeOnTheScreen();
  });

  it('shows the unsaved mark before the close button on a dirty tab that is not active', async () => {
    await render(<Example />);
    expect(screen.queryByRole('img', { name: 'Unsaved changes' })).toBeNull();

    await screen.rerender(<Example dirty />);
    expect(screen.getByRole('img', { name: 'Unsaved changes' })).toBeOnTheScreen();

    await screen.rerender(<Example dirty active />);
    expect(screen.queryByRole('img', { name: 'Unsaved changes' })).toBeNull();
  });

  it('names the close button "Close" when the caller gives no label', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    await render(
      <ClosableTab>
        <ClosableTabCloseButton onPress={onClose} />
      </ClosableTab>,
    );

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('ClosableTabCloseButton handlers', () => {
  it('runs its own press-in handler', async () => {
    const onPressIn = jest.fn();
    await render(
      <ClosableTab>
        <ItemActions>
          <ClosableTabCloseButton aria-label="Close page.tsx" onPressIn={onPressIn} />
        </ItemActions>
      </ClosableTab>,
    );

    await userEvent.setup().press(screen.getByRole('button', { name: 'Close page.tsx' }));

    expect(onPressIn).toHaveBeenCalledTimes(1);
  });
});
