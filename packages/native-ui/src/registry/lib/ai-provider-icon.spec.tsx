import { render, screen } from '@testing-library/react-native';
import { aiProviderMappings, resolveAiProviderMark } from '@zeroxsolutions/icons/ai-provider-mappings';
import { brandMarkChain, brandMarkUrlFor } from '@zeroxsolutions/icons/brand-mark-url';
import { AiProviderIcon } from './ai-provider-icon';

/** expo-image's Image, drawn as a view whose hint is the URL it would request. */
jest.mock('expo-image', () => {
  const React: typeof import('react') = jest.requireActual('react');
  const ReactNative: typeof import('react-native') = jest.requireActual('react-native');
  function Image({ source }: { source: string }) {
    return React.createElement(ReactNative.View, { testID: 'brand-mark-image', accessibilityHint: source });
  }
  return { Image };
});

/** The URL the drawn mark's image requested, or `undefined` where no image is drawn. */
function drawnUrl(): string | undefined {
  return screen.queryByTestId('brand-mark-image', { includeHiddenElements: true })?.props.accessibilityHint;
}

describe('AiProviderIcon', () => {
  const keys = aiProviderMappings.flatMap((mapping) => mapping.keywords);

  it.each([...keys, ...keys.map((key) => key.toUpperCase())])(
    "draws the mark the package resolves %s to, in the type's first variant",
    async (key) => {
      const mark = resolveAiProviderMark(key);
      if (!mark) throw new Error(`the package resolves ${key} to no mark`);
      await render(<AiProviderIcon provider={key} type="avatar" />);

      expect(drawnUrl()).toBe(brandMarkUrlFor(mark, brandMarkChain(mark, 'avatar')[0] ?? 'avatar'));
    },
  );

  it('draws a placeholder, named by its label, for a key that resolves to no mark', async () => {
    await render(<AiProviderIcon provider="no-such-provider" label="Unknown provider" />);

    expect(drawnUrl()).toBeUndefined();
    expect(screen.getByRole('img', { name: 'Unknown provider' })).toBeOnTheScreen();
  });
});
