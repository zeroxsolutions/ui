import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { caretAfter, mountDocument, mountEmail, mountSms } from '../../../../../test/chrome-host.testing';

describe('an editor whose chrome a host draws', () => {
  it.each([
    ['email', mountEmail.bind(null, 'host')],
    ['sms', mountSms],
    ['document', mountDocument],
  ])('asks the host for the slash menu as the author types, in the %s editor', async (_, mount) => {
    const { requests } = await mount();
    await caretAfter('Hello');

    await userEvent.keyboard(' /he');
    await vi.waitFor(() => expect(requests.at(-1)).toMatchObject({ type: 'slash', query: 'he' }));
    await userEvent.keyboard('{Escape}');

    await vi.waitFor(() => expect(requests.at(-1)).toEqual({ type: 'slash-closed' }));
    expect(requests.map((request) => (request.type === 'slash' ? `slash '${request.query}'` : request.type))).toEqual([
      "slash ''",
      "slash 'h'",
      "slash 'he'",
      'slash-closed',
    ]);
    for (const request of requests) {
      if (request.type === 'slash') expect(request.rect).toEqual(expect.objectContaining({ x: expect.any(Number) }));
    }
    await expect.element(page.getByTestId('slash-menu')).not.toBeInTheDocument();
  });

  it.each([
    ['turns read-only', (mounted: Awaited<ReturnType<typeof mountEmail>>) => mounted.reload(true)],
    ['unmounts', (mounted: Awaited<ReturnType<typeof mountEmail>>) => mounted.unmount()],
  ])('closes the host slash menu it opened when the editor %s', async (_, leave) => {
    const mounted = await mountEmail('host');
    await caretAfter('Hello');
    await userEvent.keyboard(' /');
    await vi.waitFor(() => expect(mounted.requests.at(-1)).toMatchObject({ type: 'slash', query: '' }));

    await leave(mounted);

    await vi.waitFor(() => expect(mounted.requests.at(-1)).toEqual({ type: 'slash-closed' }));
  });
});
