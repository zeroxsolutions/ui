import { render, screen, userEvent } from '@testing-library/react-native';
import { View } from 'react-native';
import { ItemActions, ItemContent } from '../../ui/item';
import {
  ClosableTab,
  ClosableTabCloseButton,
  ClosableTabTitle,
  ClosableTabTrigger,
  type ClosableTabProps,
} from './closable-tab';

beforeEach(() => {
  jest.clearAllMocks();
});

function Example({
  name = 'page.tsx',
  onClose,
  onActivate,
  ...props
}: ClosableTabProps & { name?: string; onClose?: () => void; onActivate?: () => void }) {
  return (
    <ClosableTab {...props}>
      <ClosableTabTrigger onPress={onActivate}>
        <ItemContent>
          <ClosableTabTitle>{name}</ClosableTabTitle>
        </ItemContent>
      </ClosableTabTrigger>
      <ItemActions>
        <ClosableTabCloseButton aria-label={`Close ${name}`} onPress={onClose} />
      </ItemActions>
    </ClosableTab>
  );
}

/** Two tabs, `index.ts` on show, reporting the tab each press picks and each close button closes. */
function Strip({ onActivate, onClose }: { onActivate: (name: string) => void; onClose: (name: string) => void }) {
  return (
    <View role="tablist" aria-label="Open files">
      {['index.ts', 'page.tsx'].map((name) => (
        <Example
          key={name}
          name={name}
          active={name === 'index.ts'}
          onActivate={() => onActivate(name)}
          onClose={() => onClose(name)}
        />
      ))}
    </View>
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

describe('ClosableTabTrigger', () => {
  it('tells which tab of the strip is on show', async () => {
    await render(<Strip onActivate={jest.fn()} onClose={jest.fn()} />);

    expect(screen.getByRole('tab', { name: 'index.ts', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'page.tsx', selected: false })).toBeOnTheScreen();
  });

  it('activates the tab pressed, and not the tab whose close button is pressed', async () => {
    const user = userEvent.setup();
    const onActivate = jest.fn();
    const onClose = jest.fn();
    await render(<Strip onActivate={onActivate} onClose={onClose} />);

    await user.press(screen.getByRole('tab', { name: 'page.tsx' }));
    expect(onActivate).toHaveBeenCalledWith('page.tsx');

    await user.press(screen.getByRole('button', { name: 'Close index.ts' }));
    expect(onClose).toHaveBeenCalledWith('index.ts');
    expect(onActivate).toHaveBeenCalledTimes(1);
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
