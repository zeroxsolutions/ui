import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { OneTimeCodeInputDemo } from './one-time-code-input-demo';

describe('OneTimeCodeInputDemo', () => {
  it('fills the code as it is typed, and offers Verify only once all six digits are in', async () => {
    await render(<OneTimeCodeInputDemo />);
    const code = page.getByLabelText('Verification code');
    const verify = page.getByRole('button', { name: 'Verify' });

    await userEvent.type(code, '482');

    await expect.element(code).toHaveValue('482');
    await expect.element(verify).toBeDisabled();

    await userEvent.type(code, '913');

    await expect.element(code).toHaveValue('482913');
    await expect.element(verify).toBeEnabled();
  });
});
