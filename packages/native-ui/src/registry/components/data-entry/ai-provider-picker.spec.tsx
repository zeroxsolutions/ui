import { render, screen, userEvent } from '@testing-library/react-native';
import { Text } from '../../ui/text';
import { AiProviderCard, AiProviderCardTrigger } from '../data-display/ai-provider-card';
import { AiProviderPicker } from './ai-provider-picker';

describe('AiProviderPicker', () => {
  it('picks a provider from the cards composed in it, and draws no other', async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    await render(
      <AiProviderPicker>
        {['OpenAI', 'Anthropic Claude'].map((name) => (
          <AiProviderCard key={name}>
            <Text>{name}</Text>
            <AiProviderCardTrigger aria-label={`Select ${name}`} onPress={() => onSelect(name)} />
          </AiProviderCard>
        ))}
      </AiProviderPicker>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);

    await user.press(screen.getByRole('button', { name: 'Select Anthropic Claude' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('Anthropic Claude');
  });
});
