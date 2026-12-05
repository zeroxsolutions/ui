import { render, screen, userEvent } from '@testing-library/react-native';
import { ItemActions, ItemContent } from '../../ui/item';
import {
  ClosableTab,
  ClosableTabCloseButton,
  ClosableTabList,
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
    <ClosableTabList aria-label="Open files">
      <Tab name={name} onClose={onClose} onActivate={onActivate} {...props} />
    </ClosableTabList>
  );
}

function Tab({
  name,
  onClose,
  onActivate,
  ...props
}: ClosableTabProps & { name: string; onClose?: () => void; onActivate?: () => void }) {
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
    <ClosableTabList aria-label="Open files">
      {['index.ts', 'page.tsx'].map((name) => (
        <Tab
          key={name}
          name={name}
          active={name === 'index.ts'}
          onActivate={() => onActivate(name)}
          onClose={() => onClose(name)}
        />
      ))}
    </ClosableTabList>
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
      <ClosableTabList aria-label="Open files">
        <ClosableTab>
          <ClosableTabCloseButton onPress={onClose} />
        </ClosableTab>
      </ClosableTabList>,
    );

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('ClosableTabList', () => {
  it('draws the strip as a tablist named by its label', async () => {
    await render(<Strip onActivate={jest.fn()} onClose={jest.fn()} />);

    // A tablist is a container, not one accessibility element, so the role queries do not match it by role.
    expect(screen.getByLabelText('Open files')).toHaveProp('role', 'tablist');
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  it('names its strip when a trigger or a close button is drawn outside one', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await expect(
        render(
          <ClosableTab>
            <ClosableTabTrigger />
          </ClosableTab>,
        ),
      ).rejects.toThrow('ClosableTabTrigger must be inside ClosableTabList');
      await expect(
        render(
          <ClosableTab>
            <ClosableTabCloseButton />
          </ClosableTab>,
        ),
      ).rejects.toThrow('ClosableTabCloseButton must be inside ClosableTabList');
    } finally {
      error.mockRestore();
    }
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
      <ClosableTabList aria-label="Open files">
        <ClosableTab>
          <ItemActions>
            <ClosableTabCloseButton aria-label="Close page.tsx" onPressIn={onPressIn} />
          </ItemActions>
        </ClosableTab>
      </ClosableTabList>,
    );

    await userEvent.setup().press(screen.getByRole('button', { name: 'Close page.tsx' }));

    expect(onPressIn).toHaveBeenCalledTimes(1);
  });
});
