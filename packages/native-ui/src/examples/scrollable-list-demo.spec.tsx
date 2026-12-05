import { render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { ScrollableListDemo } from './scrollable-list-demo';

let announce: jest.SpyInstance;
let announceQueued: jest.SpyInstance;
let sendEvent: jest.SpyInstance;
const initialPlatform = Platform.OS;

beforeEach(() => {
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
  announceQueued = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => undefined);
  sendEvent = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => undefined);
});

// React Native's jest mock makes each one shared mock, so its calls carry over between tests.
afterEach(() => {
  Platform.OS = initialPlatform;
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

const remove = (title: string) => screen.getByRole('button', { name: `Remove ${title}` });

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

  it('moves the accessibility focus to the next row, then the previous, then the title', async () => {
    const user = userEvent.setup();
    await render(<ScrollableListDemo />);

    await user.press(remove('Claude Opus'));
    expect(sendEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({ props: expect.objectContaining({ accessibilityLabel: 'Remove Gemini Pro' }) }),
      'focus',
    );

    await user.press(remove('Gemini Pro'));
    expect(sendEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({ props: expect.objectContaining({ accessibilityLabel: 'Remove GPT-4o' }) }),
      'focus',
    );

    await user.press(remove('GPT-4o'));
    expect(sendEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({ props: expect.objectContaining({ role: 'heading', children: 'Models' }) }),
      'focus',
    );
    expect(sendEvent).toHaveBeenCalledTimes(3);
  });

  it('counts its rows in words, and says when none is left', async () => {
    const user = userEvent.setup();
    await render(<ScrollableListDemo />);
    expect(screen.getByText('3 models')).toBeOnTheScreen();

    await user.press(remove('GPT-4o'));
    await user.press(remove('Claude Opus'));
    expect(screen.getByText('1 model')).toBeOnTheScreen();
    expect(screen.queryByText('No models')).toBeNull();

    await user.press(remove('Gemini Pro'));
    expect(screen.getByText('0 models')).toBeOnTheScreen();
    expect(screen.getByText('No models')).toBeOnTheScreen();
  });

  it('is busy and says that it loads in a polite live region, for as long as it does', async () => {
    const user = userEvent.setup();
    await render(<ScrollableListDemo />);
    expect(screen.getByTestId('content')).not.toBeBusy();

    await user.press(screen.getByRole('button', { name: 'Show loading' }));
    expect(screen.getByText('Loading models')).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.getByTestId('content')).toBeBusy();

    await user.press(screen.getByRole('button', { name: 'Show models' }));
    expect(screen.getByText('3 models')).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.getByTestId('content')).not.toBeBusy();
  });

  it.each([
    ['ios', [['Loading models'], ['3 models']]],
    ['android', []],
  ] as const)('is announced on %s as %j, as its loading starts and ends', async (platform, spoken) => {
    Platform.OS = platform;
    const user = userEvent.setup();
    await render(<ScrollableListDemo />);

    await user.press(screen.getByRole('button', { name: 'Show loading' }));
    await user.press(screen.getByRole('button', { name: 'Show models' }));

    expect(announce.mock.calls).toEqual(spoken);
  });

  it('queues what is left for a screen reader on iOS, behind each focus move', async () => {
    Platform.OS = 'ios';
    const user = userEvent.setup();
    await render(<ScrollableListDemo />);

    for (const title of ['GPT-4o', 'Claude Opus', 'Gemini Pro']) await user.press(remove(title));

    expect(announceQueued.mock.calls).toEqual([
      ['2 models', { queue: true }],
      ['1 model', { queue: true }],
      ['No models', { queue: true }],
    ]);
    const moves = sendEvent.mock.invocationCallOrder;
    expect(announceQueued.mock.invocationCallOrder.map((order, index) => order > moves[index])).toEqual([
      true,
      true,
      true,
    ]);
  });

  it.each(['android', 'web'] as const)('queues nothing on %s, whose live region speaks', async (platform) => {
    Platform.OS = platform;
    await render(<ScrollableListDemo />);

    await userEvent.setup().press(remove('Claude Opus'));

    expect(screen.getByText('2 models')).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(announceQueued).not.toHaveBeenCalled();
  });

  it('draws the placeholders of a list that loads with no row left', async () => {
    const user = userEvent.setup();
    await render(<ScrollableListDemo />);
    for (const title of ['GPT-4o', 'Claude Opus', 'Gemini Pro']) await user.press(remove(title));

    await user.press(screen.getByRole('button', { name: 'Show loading' }));

    expect(screen.getByTestId('loading').children).toHaveLength(3);
    expect(screen.queryByText('No models')).toBeNull();
  });
});
