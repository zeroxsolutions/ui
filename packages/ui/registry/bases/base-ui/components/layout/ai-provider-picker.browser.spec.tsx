import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { AiProviderCard, AiProviderCardTrigger } from '../data-display/ai-provider-card';
import { AiProviderPicker } from './ai-provider-picker';

describe('AiProviderPicker', () => {
  it('picks a provider from the cards composed in it, and draws no other', async () => {
    const onSelect = vi.fn();
    await render(
      <AiProviderPicker>
        {['OpenAI', 'Anthropic Claude'].map((name) => (
          <AiProviderCard key={name}>
            {name}
            <AiProviderCardTrigger aria-label={`Select ${name}`} onClick={() => onSelect(name)} />
          </AiProviderCard>
        ))}
      </AiProviderPicker>,
    );
    expect(page.getByRole('button').elements()).toHaveLength(2);

    await userEvent.click(page.getByRole('button', { name: 'Select Anthropic Claude' }), { timeout: 3_000 });

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Anthropic Claude');
  });
});
