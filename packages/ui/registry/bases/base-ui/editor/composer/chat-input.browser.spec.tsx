import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChatCommand, ChatMessagePayload, ChatPerson } from '@zeroxsolutions/editor-core/composer/index';
import { commitComposition, compose, pressEnter } from '../../../../../test/composition';
import { commandTrigger, mentionTrigger } from './composer-triggers';
import { ChatInput, ChatInputActions, ChatInputContent, ChatInputSend } from './chat-input';

const commands: ChatCommand[] = [
  { id: 'image', name: 'image-gen', label: 'Image' },
  { id: 'video', name: 'video', label: 'Video' },
];
const people = [{ id: 'u1', label: 'Ada' }];
const menu = page.getByTestId('trigger-menu');

/** What the host's own listener for `type` on the window is handed until the case ends, kept from the runner. */
function hostErrors(type: 'error' | 'unhandledrejection'): unknown[] {
  const seen: unknown[] = [];
  const listener = (event: Event): void => {
    event.preventDefault();
    event.stopImmediatePropagation();
    seen.push(event instanceof PromiseRejectionEvent ? event.reason : (event as ErrorEvent).error);
  };
  window.addEventListener(type, listener, true);
  onTestFinished(() => window.removeEventListener(type, listener, true));
  return seen;
}

/** Draws the chat input on the shipped triggers and puts the caret in it. */
async function mount(): Promise<{ submitted: ChatMessagePayload[] }> {
  const submitted: ChatMessagePayload[] = [];
  const triggers = [mentionTrigger({ people }), commandTrigger(commands)];
  await render(<ChatInput label="Message" triggers={triggers} onSubmit={(payload) => submitted.push(payload)} />);
  await userEvent.click(page.getByRole('textbox', { name: 'Message' }));
  return { submitted };
}

describe('ChatInput', () => {
  it('sends the typed text and the picked mention on Enter, then clears', async () => {
    const { submitted } = await mount();
    await userEvent.keyboard('a portrait of @Ad');
    await userEvent.click(menu.getByText('Ada'));
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(submitted).toHaveLength(1));
    expect(submitted[0]).toMatchObject({
      text: expect.stringMatching(/^a portrait of @Ada/),
      tokens: { mention: [{ id: 'u1', label: 'Ada' }], command: [] },
    });
    await expect.element(page.getByRole('textbox')).toHaveTextContent('');
  });

  it('sends nothing for an empty message', async () => {
    const { submitted } = await mount();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(page.getByRole('button', { name: 'Send' }));
    expect(submitted).toEqual([]);
  });

  it('takes Shift+Enter as a new line, not a send', async () => {
    const { submitted } = await mount();
    await userEvent.keyboard('hello{Shift>}{Enter}{/Shift}again');
    expect(submitted).toEqual([]);
    await expect.element(page.getByRole('textbox')).toHaveTextContent('helloagain');
  });

  it('commits a command typed at the start as a pill and sends it under its name', async () => {
    const { submitted } = await mount();
    await userEvent.keyboard('/im');
    await expect.element(menu.getByText('Image')).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('/image-gen')).toBeVisible();
    await userEvent.keyboard('a portrait{Enter}');
    await vi.waitFor(() => expect(submitted).toHaveLength(1));
    expect(submitted[0].tokens.command).toEqual([{ id: 'image', label: 'Image', name: 'image-gen' }]);
    expect(submitted[0].text).toBe('/image-gen a portrait');
  });

  it('sends the typed message from a Send the host placed among its own actions', async () => {
    const submitted: ChatMessagePayload[] = [];
    await render(
      <ChatInput label="Message" onSubmit={(payload) => submitted.push(payload)}>
        <ChatInputContent />
        <ChatInputActions>
          <button type="button">Attach</button>
          <ChatInputSend />
        </ChatInputActions>
      </ChatInput>,
    );
    await userEvent.click(page.getByRole('textbox', { name: 'Message' }));
    await userEvent.keyboard('hello there');

    await userEvent.click(page.getByRole('button', { name: 'Send' }));

    await vi.waitFor(() => expect(submitted.map((payload) => payload.text)).toEqual(['hello there']));
    await expect.element(page.getByRole('button', { name: 'Attach' })).toBeVisible();
  });

  it('names the line by the label the host gives now', async () => {
    const view = await render(<ChatInput label="Message" onSubmit={() => {}} />);
    await expect.element(page.getByLabelText('Message')).toHaveRole('textbox');

    await view.rerender(<ChatInput label="Reply" onSubmit={() => {}} />);

    await expect.element(page.getByLabelText('Reply')).toHaveRole('textbox');
  });

  it('refuses a Send drawn outside a chat input', () => {
    expect(() => renderToString(<ChatInputSend />)).toThrow('ChatInputSend must be inside ChatInput');
  });
});

describe('ChatInput, Enter while a trigger menu loads its options', () => {
  type Lookup = { found: Promise<ChatPerson[]>; resolve(people: ChatPerson[]): void; reject(error: Error): void };

  /** Draws the chat input on an `@` trigger whose lookups, one per query, stay pending until the case settles them. */
  async function mountLookups(): Promise<{
    submitted: ChatMessagePayload[];
    lookup(query: string): Lookup;
    editor(): IEditor;
  }> {
    const submitted: ChatMessagePayload[] = [];
    const lookups = new Map<string, Lookup>();
    const lookup = (query: string): Lookup => {
      const known = lookups.get(query);
      if (known) return known;
      let settle!: Pick<Lookup, 'resolve' | 'reject'>;
      const found = new Promise<ChatPerson[]>((resolve, reject) => (settle = { resolve, reject }));
      const made = { found, ...settle };
      lookups.set(query, made);
      return made;
    };
    let ready: IEditor | null = null;
    await render(
      <ChatInput
        label="Message"
        triggers={[mentionTrigger({ onQuery: (query) => lookup(query).found })]}
        onSubmit={(payload) => submitted.push(payload)}
        onReady={(editor) => (ready = editor)}
      />,
    );
    await userEvent.click(page.getByRole('textbox', { name: 'Message' }));
    return { submitted, lookup, editor: () => ready as unknown as IEditor };
  }

  // A combobox while a trigger menu lists an option, a textbox otherwise.
  const line = page.getByRole('textbox', { name: 'Message' }).or(page.getByRole('combobox', { name: 'Message' }));
  const texts = (submitted: ChatMessagePayload[]): string[] => submitted.map((payload) => payload.text);

  /** Opens the menu listing Ada, whose row leaves it only once a later lookup has been read. */
  async function listAda(lookup: (query: string) => Lookup): Promise<void> {
    lookup('').resolve(people);
    await userEvent.keyboard('hi @');
    await expect.element(menu.getByText('Ada')).toBeVisible();
  }

  it('sends nothing and keeps the text', async () => {
    const { submitted } = await mountLookups();
    await userEvent.keyboard('hi @z');
    await expect.element(menu).toBeVisible();

    await userEvent.keyboard('{Enter}x');

    await expect.element(line).toHaveTextContent(/x$/);
    expect(submitted).toEqual([]);
    await expect.element(line).toHaveTextContent('hi @zx');
  });

  it('picks none of the earlier options', async () => {
    const { submitted, lookup, editor } = await mountLookups();
    await listAda(lookup);
    await userEvent.keyboard('z');
    await vi.waitFor(() => expect(editor().getText()).toBe('hi @z'));
    await expect.element(menu.getByText('Ada')).toBeVisible();

    await userEvent.keyboard('{Enter}x');

    await expect.element(line).toHaveTextContent(/x$/);
    expect(editor().getText()).toBe('hi @zx');
    expect(submitted).toEqual([]);
  });

  it('lets the host see a lookup that fails after the menu closed', async () => {
    const { lookup } = await mountLookups();
    await userEvent.keyboard('hi @');
    await expect.element(menu).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(menu).not.toBeInTheDocument();
    const seen = hostErrors('unhandledrejection');
    const down = new Error('the directory is down');

    lookup('').reject(down);

    await vi.waitFor(() => expect(seen).toEqual([down]));
  });

  it('sends once the source throws, which the host sees', async () => {
    const down = new Error('the directory is down');
    const submitted: ChatMessagePayload[] = [];
    const onQuery = (query: string): ChatPerson[] => {
      if (query === 'z') throw down;
      return people;
    };
    await render(
      <ChatInput
        label="Message"
        triggers={[mentionTrigger({ onQuery })]}
        onSubmit={(payload) => submitted.push(payload)}
      />,
    );
    await userEvent.click(line);
    await userEvent.keyboard('hi @');
    await expect.element(menu.getByText('Ada')).toBeVisible();
    const seen = hostErrors('error');
    await userEvent.keyboard('z');
    await vi.waitFor(() => expect(seen).toContain(down));
    await expect.element(menu.getByText('Ada')).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => expect(texts(submitted)).toEqual(['hi @z']));
  });

  it('keeps Shift+Enter a new line', async () => {
    const { submitted, editor } = await mountLookups();
    await userEvent.keyboard('hi @z');
    await expect.element(menu).toBeVisible();

    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');

    await vi.waitFor(() =>
      expect(
        editor()
          .getJSON()
          .content?.[0]?.content?.map((node) => node.type),
      ).toContain('hardBreak'),
    );
    expect(submitted).toEqual([]);
  });

  it('sends once the lookup answers with no match', async () => {
    const { submitted, lookup } = await mountLookups();
    await listAda(lookup);
    await userEvent.keyboard('z');
    lookup('z').resolve([]);
    await expect.element(menu.getByText('Ada')).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => expect(texts(submitted)).toEqual(['hi @z']));
  });

  it('sends once the lookup fails', async () => {
    const { submitted, lookup } = await mountLookups();
    await listAda(lookup);
    await userEvent.keyboard('z');
    const seen = hostErrors('unhandledrejection');
    const down = new Error('the directory is down');
    lookup('z').reject(down);
    await expect.element(menu.getByText('Ada')).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => expect(texts(submitted)).toEqual(['hi @z']));
    await vi.waitFor(() => expect(seen).toEqual([down]));
  });

  it('sends when the query was answered before an earlier one, whose options stay out', async () => {
    const { submitted, lookup } = await mountLookups();
    await listAda(lookup);
    await userEvent.keyboard('zy');
    lookup('zy').resolve([]);
    await expect.element(menu.getByText('Ada')).not.toBeInTheDocument();
    lookup('z').resolve([{ id: 'u2', label: 'Zoe' }]);
    await lookup('z').found;
    await new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
    await expect.element(menu.getByText('Zoe')).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => expect(texts(submitted)).toEqual(['hi @zy']));
  });

  it('sends after Escape closed the menu', async () => {
    const { submitted } = await mountLookups();
    await userEvent.keyboard('hi @z');
    await expect.element(menu).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(menu).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => expect(texts(submitted)).toEqual(['hi @z']));
  });

  it('sends after the trigger was deleted', async () => {
    const { submitted } = await mountLookups();
    await userEvent.keyboard('hi @');
    await expect.element(menu).toBeVisible();
    await userEvent.keyboard('{Backspace}');
    await expect.element(menu).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => expect(texts(submitted).map((text) => text.trim())).toEqual(['hi']));
  });
});

describe('ChatInput, the Enter that is not a send', () => {
  // A combobox while a trigger menu lists an option, a textbox otherwise.
  const line = page.getByRole('textbox', { name: 'Message' }).or(page.getByRole('combobox', { name: 'Message' }));

  /** Draws the chat input on an `@` trigger that answers at once, with the caret in it. */
  async function mountMentions(): Promise<{ submitted: ChatMessagePayload[]; editor(): IEditor }> {
    const submitted: ChatMessagePayload[] = [];
    let ready: IEditor | null = null;
    await render(
      <ChatInput
        label="Message"
        triggers={[mentionTrigger({ people })]}
        onSubmit={(payload) => submitted.push(payload)}
        onReady={(editor) => (ready = editor)}
      />,
    );
    await userEvent.click(line);
    return { submitted, editor: () => ready as unknown as IEditor };
  }

  const types = (editor: IEditor) => editor.getJSON().content?.[0]?.content?.map((node) => node.type);

  it('breaks the line on Shift+Enter while a menu lists an option', async () => {
    const { submitted, editor } = await mountMentions();
    await userEvent.keyboard('hi @');
    await expect.element(menu.getByText('Ada')).toBeVisible();

    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');

    await expect.element(menu).not.toBeInTheDocument();
    expect(types(editor())).toEqual(['text', 'hardBreak']);
    expect(submitted).toEqual([]);
  });

  it('sends nothing on the Enter that ends a composition', async () => {
    const { submitted } = await mountMentions();
    await userEvent.keyboard('xin ');
    await compose('cha\u0300o');
    expect(await pressEnter(13)).toEqual({ isComposing: true, keyCode: 13 });
    await commitComposition('ch\u00e0o');

    await expect.element(line).toHaveTextContent('xin ch\u00e0o');
    expect(submitted).toEqual([]);

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => expect(submitted.map((payload) => payload.text)).toEqual(['xin ch\u00e0o']));
  });

  it('picks nothing on the Enter that ends a composition while a menu lists an option', async () => {
    const { submitted, editor } = await mountMentions();
    await userEvent.keyboard('hi @');
    await compose('Ad');
    await expect.element(menu.getByText('Ada')).toBeVisible();
    expect(await pressEnter(13)).toEqual({ isComposing: true, keyCode: 13 });
    await commitComposition('Ad');

    await vi.waitFor(() => expect(types(editor())).toEqual(['text']));
    await expect.element(line).toHaveTextContent('hi @Ad');
    expect(submitted).toEqual([]);
  });

  it('sends nothing on an Enter the input method took, after the composition ended', async () => {
    const { submitted } = await mountMentions();
    await userEvent.keyboard('hi');
    expect(await pressEnter(229)).toEqual({ isComposing: false, keyCode: 229 });

    await userEvent.keyboard('x');

    await expect.element(line).toHaveTextContent(/x$/);
    expect(submitted).toEqual([]);
  });

  it('picks nothing on an Enter the input method took, while a menu lists an option', async () => {
    const { submitted, editor } = await mountMentions();
    await userEvent.keyboard('hi @A');
    await expect.element(menu.getByText('Ada')).toBeVisible();
    expect(await pressEnter(229)).toEqual({ isComposing: false, keyCode: 229 });

    await userEvent.keyboard('x');

    await expect.element(line).toHaveTextContent(/x$/);
    expect(editor().getText()).toBe('hi @Ax');
    expect(submitted).toEqual([]);
  });
});
