import { PortalHost } from '@rn-primitives/portal';
import { act, render, screen, within } from '@testing-library/react-native';
import { View } from 'react-native';
import { makeMutable, type SharedValue } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text } from '../../ui/text';
import { EditorKeyboardDock } from './editor-keyboard-dock';

/** The keyboard the dock reads: its height, which each case moves as a keyboard rising would. */
const mockKeyboard: { height: SharedValue<number> | null } = { height: null };

// Jest has no keyboard to subscribe to; the stand-in holds the height a device would report.
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<typeof import('react-native-reanimated')>('react-native-reanimated');
  return {
    __esModule: true,
    ...actual,
    default: actual.default,
    useAnimatedKeyboard: () => {
      mockKeyboard.height ??= actual.makeMutable(0);
      return { height: mockKeyboard.height, state: actual.makeMutable(0) };
    },
  };
});

beforeEach(() => {
  mockKeyboard.height = makeMutable(0);
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

/** Moves the keyboard to `height`, as the system reports it rising or falling. */
async function keyboardAt(height: number): Promise<void> {
  await act(async () => {
    mockKeyboard.height!.value = height;
    jest.advanceTimersByTime(16);
  });
}

const PHONE = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('EditorKeyboardDock', () => {
  it("rides in the screen's PortalHost, on the keyboard as it rises and falls and on the bottom inset while it is down", async () => {
    await render(
      <SafeAreaProvider initialMetrics={PHONE}>
        <View testID="editor">
          <EditorKeyboardDock testID="dock">
            <Text>Toolbar</Text>
          </EditorKeyboardDock>
        </View>
        <View testID="screen">
          <PortalHost />
        </View>
      </SafeAreaProvider>,
    );
    expect(within(screen.getByTestId('editor')).queryByText('Toolbar')).toBeNull();
    const dock = within(screen.getByTestId('screen')).getByTestId('dock');
    expect(dock).toHaveTextContent('Toolbar');
    expect(dock).toHaveAnimatedStyle({ bottom: 34 });

    await keyboardAt(336);
    expect(screen.getByTestId('dock')).toHaveAnimatedStyle({ bottom: 336 });

    await keyboardAt(0);
    expect(screen.getByTestId('dock')).toHaveAnimatedStyle({ bottom: 34 });
  });

  it('sits at the bottom edge in a screen with no safe-area provider', async () => {
    await render(
      <>
        <EditorKeyboardDock testID="dock">
          <Text>Toolbar</Text>
        </EditorKeyboardDock>
        <PortalHost />
      </>,
    );
    expect(screen.getByTestId('dock')).toHaveAnimatedStyle({ bottom: 0 });

    await keyboardAt(291);
    expect(screen.getByTestId('dock')).toHaveAnimatedStyle({ bottom: 291 });
  });
});
