import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { mountEmail } from '../../../../../test/chrome-host.testing';

describe('an editor whose chrome a host draws', () => {
  it('asks the host for the link panel with the link at the caret', async () => {
    const { editor, requests } = await mountEmail('host');
    await expect.element(page.getByTestId('email-link-popover')).not.toBeInTheDocument();
    await userEvent.dblClick(page.getByRole('textbox', { name: 'Body' }).getByText('Hello'));
    await expect.poll(() => getSelection()?.toString()).toBe('Hello');

    expect(editor.run('editEmailLink')).toBe(true);
    const asked = requests.filter((request) => request.type === 'link');
    expect(asked).toEqual([
      {
        type: 'link',
        href: null,
        target: 'text',
        problems: null,
        rect: { x: expect.any(Number), y: expect.any(Number), width: expect.any(Number), height: expect.any(Number) },
      },
    ]);
    expect(asked[0].type === 'link' && asked[0].rect.width).toBeGreaterThan(0);

    expect(editor.run('applyLink', { href: 'https://example.test' })).toBe(true);
    await userEvent.click(page.getByRole('textbox', { name: 'Body' }).getByText('Hello'));
    expect(editor.run('editEmailLink')).toBe(true);
    expect(requests.at(-1)).toMatchObject({ type: 'link', href: 'https://example.test', target: 'text' });
    await expect.element(page.getByTestId('email-link-popover')).not.toBeInTheDocument();
  });

  it('applies and removes the link the host was asked for', async () => {
    const { editor } = await mountEmail('host');
    const textbox = page.getByRole('textbox', { name: 'Body' });
    await userEvent.dblClick(textbox.getByText('Hello'));
    await expect.poll(() => getSelection()?.toString()).toBe('Hello');

    expect(editor.run('applyLink', { href: 'https://example.test' })).toBe(true);
    await expect.element(textbox.getByRole('link', { name: 'Hello' })).toHaveAttribute('href', 'https://example.test');

    // A caret inside the link takes the whole link off.
    await userEvent.click(textbox.getByText('Hello'));
    expect(editor.run('applyLink', { href: null })).toBe(true);
    await expect.element(textbox.getByRole('link')).not.toBeInTheDocument();
  });
});
