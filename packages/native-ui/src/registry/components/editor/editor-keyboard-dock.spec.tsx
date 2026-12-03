import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text } from '../../ui/text';
import { EditorKeyboardDock } from './editor-keyboard-dock';

describe('EditorKeyboardDock', () => {
  it('draws what it holds in a screen with no safe-area provider', async () => {
    await render(
      <EditorKeyboardDock>
        <Text>Toolbar</Text>
      </EditorKeyboardDock>,
    );

    expect(screen.getByText('Toolbar')).toBeOnTheScreen();
  });

  it('draws what it holds inside a safe-area provider', async () => {
    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}
      >
        <EditorKeyboardDock>
          <Text>Toolbar</Text>
        </EditorKeyboardDock>
      </SafeAreaProvider>,
    );

    expect(screen.getByText('Toolbar')).toBeOnTheScreen();
  });
});
