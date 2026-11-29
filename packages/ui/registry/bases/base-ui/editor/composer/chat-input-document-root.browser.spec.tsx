import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { ChatMessagePayload } from '@zeroxsolutions/editor-core/composer/index';
import { mentionTrigger } from './composer-triggers';
import { ChatInput } from './chat-input';

const menu = page.getByTestId('trigger-menu');

// A file of its own: React listens on a document only where no root has been mounted in it before.
describe('ChatInput on a root hydrated on the document', () => {
  it('leaves Enter to a menu listing an option', async () => {
    const mismatches: unknown[] = [];
    const submitted: ChatMessagePayload[] = [];
    const triggers = [mentionTrigger({ people: [{ id: 'u1', label: 'Ada' }] })];
    const site = (
      <html suppressHydrationWarning>
        <head suppressHydrationWarning />
        <body suppressHydrationWarning>
          <ChatInput label="Message" triggers={triggers} onSubmit={(payload) => submitted.push(payload)} />
        </body>
      </html>
    );
    // As Next.js hydrates a page: React listens on the document before any menu does.
    document.body.innerHTML = new DOMParser().parseFromString(renderToString(site), 'text/html').body.innerHTML;
    const root = hydrateRoot(document, site, { onRecoverableError: (error) => mismatches.push(error) });
    onTestFinished(() => root.unmount());
    await userEvent.click(page.getByRole('textbox', { name: 'Message' }));
    await userEvent.keyboard('hello @Ad');
    await expect.element(menu.getByText('Ada')).toBeVisible();

    await userEvent.keyboard('{Enter}');

    // The menu closes whether Enter picked its option or sent the message.
    await expect.element(menu).not.toBeInTheDocument();
    expect(submitted).toEqual([]);
    await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveTextContent('hello @Ada');
    expect(mismatches).toEqual([]);
  });
});
